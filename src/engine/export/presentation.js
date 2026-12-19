/*
 * exportPresentation (ARCHITECTURE §8.8): editorial look sheets for a
 * collection, 1920 × 1080 × scale PNGs, plus a cover sheet. Cooperative:
 * every garment plate renders through renderGarmentAsync, progress moves per
 * region / band / overlay, and an abort rejects with AppError 'export/aborted'
 * promptly. Each sheet's plates are freed as soon as the sheet is encoded.
 */
import { ARTBOARD, CAPS, LIMITS, SEASONS, STAGE_BACKGROUNDS } from '@/constants';
import { getMotif } from '@/assets/motifs';
import { context2d, newCanvas, releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { getSilhouetteBounds, loadSourceImageOrNull, releaseScratch, resolveStageColor } from '@/engine/garment';
import { resolveSource } from '@/engine/motif';
import { exportTile } from '@/engine/pattern';
import { AppError } from '@/utils/errors.js';
import { slugify } from '@/utils/ids.js';
import { clamp } from '@/utils/math.js';
import { sanitizeMultiline, sanitizeText } from '@/utils/text.js';
import { canvasToBlob } from './blob.js';
import { coverPlates, drawCoverSheet } from './coverSheet.js';
import { drawLookSheet, LOOK_LAYOUT, measureLookText, SHEET_SIZE } from './lookSheet.js';
import { countPlateSteps, fitGarment, renderPlateView } from './plates.js';
import { createProgress } from './progress.js';
import { loadSheetFonts } from './sheetText.js';
import { assertExportSize } from './validate.js';

const MAX_DETAIL_SCALE = 3;
const invalid = (message) => new AppError('export/invalid-request', message);

/** Look text with fallbacks to the project's own look details. */
export function resolveLookMeta(look, index) {
  const meta = look.meta ?? {};
  const own = look.project?.look ?? {};
  const number = sanitizeText(String(meta.number ?? String(index + 1).padStart(2, '0')), 8);
  const list = (value) => (Array.isArray(value) ? value.map((v) => sanitizeText(v, CAPS.fieldLength)).filter(Boolean) : sanitizeText(value, CAPS.fieldLength));
  const seasonId = meta.season ?? own.season;
  return {
    number,
    title: sanitizeText(meta.title ?? look.project?.name ?? `Look ${number}`, CAPS.projectNameLength),
    description: sanitizeMultiline(meta.description ?? own.description ?? '', CAPS.descriptionLength),
    fabric: list(meta.fabric ?? own.fabric ?? ''),
    details: list(meta.details ?? own.details ?? ''),
    season: SEASONS.find((s) => s.id === seasonId)?.label ?? sanitizeText(seasonId ?? '', 40),
  };
}

const plateColorOf = (project) => resolveStageColor(project) ?? STAGE_BACKGROUNDS[0].color;

/**
 * The look's most telling print: first visible region (front view order) with a visible print layer
 * whose source still exists (a deleted upload is passed over).
 */
function heroPrint(project, garment, resolvers) {
  for (const viewId of ['front', 'back']) {
    for (const region of garment.views?.[viewId]?.regions ?? []) {
      const style = project.regions?.[region.id];
      if (!style || style.visible === false) continue;
      const layer = (style.prints ?? []).find((l) => l?.source && l.visible !== false && (!resolvers || resolveSource(l.source, resolvers)));
      if (layer) return { region, style, layer };
    }
  }
  return null;
}

async function buildSwatch(project, garment, s, resolvers) {
  const hero = heroPrint(project, garment, resolvers);
  const label = (region) => garment.regions?.find((meta) => meta.id === region.id)?.label ?? region.id;
  const plain = () => {
    const region = garment.views.front.regions.find((r) => project.regions?.[r.id]?.visible !== false);
    return { color: project.regions?.[region?.id]?.color, label: 'PLAIN DYED', name: region ? label(region) : '' };
  };
  if (!hero) return plain();
  const area = { w: LOOK_LAYOUT.swatch.w, h: LOOK_LAYOUT.swatch.h - 118 };
  const pixelSize = clamp(Math.round(Math.max(area.w, area.h) * s), LIMITS.tilePixels.min, LIMITS.tilePixels.max);
  const image = await loadSourceImageOrNull(hero.layer.source, hero.layer.colors ?? {}, pixelSize, resolvers, 'presentation swatch');
  if (!image) return plain();
  const canvas = exportTile(hero.layer, { pixelSize, image, background: hero.style.color });
  const motifName = hero.layer.source.kind === 'motif' ? getMotif(hero.layer.source.motifId)?.name : 'Your artwork';
  return { canvas, color: hero.style.color, label: `PRINT  ·  ${label(hero.region).toUpperCase()}`, name: motifName ?? '' };
}

/** Progress steps of one look: its three plate renders plus swatch, compose and save. */
function countLookSteps(look) {
  const { project, garment } = look;
  const plates = countPlateSteps(project, garment, 'front') * 2 + (garment.views?.back ? countPlateSteps(project, garment, 'back') : 0);
  return plates + 3;
}

async function buildLookParts(look, index, s, resolvers, measureCtx, progress) {
  const { project, garment } = look;
  const meta = resolveLookMeta(look, index);
  const plateColor = plateColorOf(project);
  const { text, plate, top, detail } = LOOK_LAYOUT;
  const avoid = { x: text.x - 12, y: text.y - 12, w: text.w + 72, h: measureLookText(measureCtx, meta) + 24 };
  const frontPlacement = fitGarment(garment, 'front', plate, { avoid });
  const name = `Look ${index + 1}`;
  const front = {
    render: await renderPlateView(project, garment, 'front', frontPlacement.g * s, resolvers, progress.renderScheduler(`${name}, front`)),
    placement: frontPlacement,
  };

  let back = null;
  if (garment.views?.back) {
    const rect = { x: top.x + top.w * 0.4, y: top.y, w: top.w * 0.6, h: top.h };
    const placement = fitGarment(garment, 'back', rect, { fill: 0.9, bottom: 0.04, align: 'center' });
    back = { render: await renderPlateView(project, garment, 'back', placement.g * s, resolvers, progress.renderScheduler(`${name}, back`)), placement };
  }

  const sb = getSilhouetteBounds(garment, 'front');
  const cw = sb.width * 0.46;
  const ch = (cw * detail.h) / detail.w;
  const cx = clamp(sb.x + sb.width / 2, cw / 2, ARTBOARD.width - cw / 2);
  const cy = clamp(sb.y + sb.height * 0.34, ch / 2, ARTBOARD.height - ch / 2);
  const r = Math.min(MAX_DETAIL_SCALE, (detail.w * s) / cw);
  const detailRender = await renderPlateView(project, garment, 'front', r, resolvers, progress.renderScheduler(`${name}, detail`));
  const crop = { sx: (cx - cw / 2) * r, sy: (cy - ch / 2) * r, sw: cw * r, sh: ch * r };

  const palette = (project.palette ?? []).filter((c) => typeof c === 'string').slice(0, 9);
  await progress.step(`${name}: cutting the print swatch`);
  const swatch = await buildSwatch(project, garment, s, resolvers);
  return { meta, plateColor, front, back, detail: { render: detailRender, crop }, swatch, palette };
}

/** Free a look's plates once its sheet is drawn (the front plate stays when the cover still needs it). */
function releaseLookParts(parts, { keepFront }) {
  if (!keepFront) releaseCanvas(parts.front?.render);
  releaseCanvas(parts.back?.render);
  releaseCanvas(parts.detail?.render);
  releaseCanvas(parts.swatch?.canvas);
}

function validateLooks({ collection, looks, scale }) {
  if (!collection || typeof collection !== 'object') throw invalid('Choose a collection to present.');
  if (!Array.isArray(looks) || looks.length === 0) throw invalid('This collection has no looks to present yet.');
  if (looks.length > CAPS.collectionLooks) throw invalid(`A presentation can hold at most ${CAPS.collectionLooks} looks.`);
  looks.forEach((look, index) => {
    if (!look?.project?.regions || !look.garment?.views?.front) throw invalid(`Look ${index + 1} could not be read.`);
  });
  const s = Number(scale ?? 1);
  if (!Number.isFinite(s)) throw invalid('Choose an export size.');
  return clamp(Math.round(s), LIMITS.exportScale.min, LIMITS.exportScale.max);
}

function newSheet(s) {
  const canvas = newCanvas(SHEET_SIZE.width * s, SHEET_SIZE.height * s);
  const ctx = context2d(canvas);
  ctx.setTransform(s, 0, 0, s, 0, 0);
  return { canvas, ctx };
}

/**
 * @param {{ collection: { name: string, subtitle?: string, description?: string, intro?: string, designer?: string, season?: string },
 *   looks: Array<{ project: object, garment: object, meta?: object }>, scale?: number, resolvers: object,
 *   onProgress?: Function, signal?: AbortSignal }} options
 * @returns {Promise<Array<{ blob: Blob, fileName: string, width: number, height: number }>>} cover first, then one sheet per look
 */
export async function exportPresentation({ collection, looks, scale = 1, onProgress, signal, resolvers } = {}) {
  const s = validateLooks({ collection, looks, scale });
  assertExportSize(SHEET_SIZE.width * s, SHEET_SIZE.height * s);
  const total = 3 + looks.reduce((sum, look) => sum + countLookSteps(look), 0);
  const progress = createProgress(onProgress, signal, total);
  const base = slugify(collection.name, 'collection');
  progress.advance('Loading typefaces');
  await loadSheetFonts();
  progress.check();
  const sheets = [];
  const plates = [];
  try {
    for (const [index, look] of looks.entries()) {
      const { canvas, ctx } = newSheet(s);
      try {
        const parts = await buildLookParts(look, index, s, resolvers, ctx, progress);
        const keepFront = plates.length < 3;
        if (keepFront) plates.push({ look, parts });
        await progress.step(`Composing look ${index + 1}`);
        drawLookSheet(ctx, parts);
        releaseLookParts(parts, { keepFront });
        await progress.step(`Saving look ${index + 1}`);
        const blob = await canvasToBlob(canvas, 'image/png');
        progress.check();
        const fileName = `${base}-${slugify(parts.meta.number, String(index + 1))}-${slugify(parts.meta.title, 'look')}.png`;
        sheets.push({ blob, fileName, width: canvas.width, height: canvas.height });
      } finally {
        releaseCanvas(canvas);
      }
    }
    await progress.step('Composing the cover');
    const { canvas, ctx } = newSheet(s);
    const rects = coverPlates(plates.length);
    const coverParts = plates.map(({ look, parts }, index) => ({
      render: parts.front.render,
      placement: fitGarment(look.garment, 'front', rects[index], { fill: 0.8, bottom: 0.09, align: 'center' }),
      color: parts.plateColor,
      caption: `LOOK ${parts.meta.number}  ·  ${parts.meta.title.toUpperCase()}`,
    }));
    const seasonLabel = SEASONS.find((entry) => entry.id === collection.season)?.label;
    drawCoverSheet(ctx, { collection, lookCount: looks.length, plates: coverParts, seasonLabel });
    await progress.step('Saving the cover');
    const cover = { blob: await canvasToBlob(canvas, 'image/png'), fileName: `${base}-00-cover.png`, width: canvas.width, height: canvas.height };
    progress.check();
    releaseCanvas(canvas);
    return [cover, ...sheets];
  } finally {
    for (const { parts } of plates) releaseCanvas(parts.front?.render);
    releaseScratch();
  }
}
