/*
 * exportPresentation (ARCHITECTURE §8.8): editorial look sheets for a
 * collection, 1920 × 1080 × scale PNGs, plus a cover sheet.
 */
import { ARTBOARD, CAPS, LIMITS, SEASONS, STAGE_BACKGROUNDS } from '@/constants';
import { getMotif } from '@/assets/motifs';
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { getSilhouetteBounds, releaseScratch, resolveStageColor } from '@/engine/garment';
import { loadSourceImage } from '@/engine/motif';
import { exportTile } from '@/engine/pattern';
import { AppError } from '@/utils/errors.js';
import { slugify } from '@/utils/ids.js';
import { clamp } from '@/utils/math.js';
import { sanitizeMultiline, sanitizeText } from '@/utils/text.js';
import { canvasToBlob } from './blob.js';
import { coverPlates, drawCoverSheet } from './coverSheet.js';
import { drawLookSheet, LOOK_LAYOUT, measureLookText, SHEET_SIZE } from './lookSheet.js';
import { fitGarment, renderPlateView } from './plates.js';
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

/** The look's most telling print: first visible region (front view order) with a visible print layer. */
function heroPrint(project, garment) {
  for (const viewId of ['front', 'back']) {
    for (const region of garment.views?.[viewId]?.regions ?? []) {
      const style = project.regions?.[region.id];
      if (!style || style.visible === false) continue;
      const layer = (style.prints ?? []).find((l) => l?.source && l.visible !== false);
      if (layer) return { region, style, layer };
    }
  }
  return null;
}

async function buildSwatch(project, garment, s, resolvers) {
  const hero = heroPrint(project, garment);
  const label = (region) => garment.regions?.find((meta) => meta.id === region.id)?.label ?? region.id;
  if (!hero) {
    const region = garment.views.front.regions.find((r) => project.regions?.[r.id]?.visible !== false);
    return { color: project.regions?.[region?.id]?.color, label: 'PLAIN DYED', name: region ? label(region) : '' };
  }
  const area = { w: LOOK_LAYOUT.swatch.w, h: LOOK_LAYOUT.swatch.h - 118 };
  const pixelSize = clamp(Math.round(Math.max(area.w, area.h) * s), LIMITS.tilePixels.min, LIMITS.tilePixels.max);
  const image = await loadSourceImage(hero.layer.source, hero.layer.colors ?? {}, pixelSize, resolvers);
  const canvas = exportTile(hero.layer, { pixelSize, image, background: hero.style.color });
  const motifName = hero.layer.source.kind === 'motif' ? getMotif(hero.layer.source.motifId)?.name : 'Your artwork';
  return { canvas, color: hero.style.color, label: `PRINT  ·  ${label(hero.region).toUpperCase()}`, name: motifName ?? '' };
}

async function buildLookParts(look, index, s, resolvers, measureCtx) {
  const { project, garment } = look;
  const meta = resolveLookMeta(look, index);
  const plateColor = plateColorOf(project);
  const { text, plate, top, detail } = LOOK_LAYOUT;
  const avoid = { x: text.x - 12, y: text.y - 12, w: text.w + 72, h: measureLookText(measureCtx, meta) + 24 };
  const frontPlacement = fitGarment(garment, 'front', plate, { avoid });
  const front = { render: await renderPlateView(project, garment, 'front', frontPlacement.g * s, resolvers), placement: frontPlacement };

  let back = null;
  if (garment.views?.back) {
    const rect = { x: top.x + top.w * 0.4, y: top.y, w: top.w * 0.6, h: top.h };
    const placement = fitGarment(garment, 'back', rect, { fill: 0.9, bottom: 0.04, align: 'center' });
    back = { render: await renderPlateView(project, garment, 'back', placement.g * s, resolvers), placement };
  }

  const sb = getSilhouetteBounds(garment, 'front');
  const cw = sb.width * 0.46;
  const ch = (cw * detail.h) / detail.w;
  const cx = clamp(sb.x + sb.width / 2, cw / 2, ARTBOARD.width - cw / 2);
  const cy = clamp(sb.y + sb.height * 0.34, ch / 2, ARTBOARD.height - ch / 2);
  const r = Math.min(MAX_DETAIL_SCALE, (detail.w * s) / cw);
  const detailRender = await renderPlateView(project, garment, 'front', r, resolvers);
  const crop = { sx: (cx - cw / 2) * r, sy: (cy - ch / 2) * r, sw: cw * r, sh: ch * r };

  const palette = (project.palette ?? []).filter((c) => typeof c === 'string').slice(0, 9);
  return { meta, plateColor, front, back, detail: { render: detailRender, crop }, swatch: await buildSwatch(project, garment, s, resolvers), palette };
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
  const progress = createProgress(onProgress, signal, 3 + looks.length * 3);
  const base = slugify(collection.name, 'collection');
  progress.advance('Loading typefaces');
  await loadSheetFonts();
  const sheets = [];
  const plates = [];
  try {
    for (const [index, look] of looks.entries()) {
      progress.advance(`Rendering look ${index + 1} of ${looks.length}`);
      const { canvas, ctx } = newSheet(s);
      const parts = await buildLookParts(look, index, s, resolvers, ctx);
      progress.advance(`Composing look ${index + 1}`);
      drawLookSheet(ctx, parts);
      progress.advance(`Saving look ${index + 1}`);
      const blob = await canvasToBlob(canvas, 'image/png');
      const fileName = `${base}-${slugify(parts.meta.number, String(index + 1))}-${slugify(parts.meta.title, 'look')}.png`;
      sheets.push({ blob, fileName, width: canvas.width, height: canvas.height });
      if (plates.length < 3) plates.push({ look, parts });
    }
    progress.advance('Composing the cover');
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
    progress.advance('Saving the cover');
    const cover = { blob: await canvasToBlob(canvas, 'image/png'), fileName: `${base}-00-cover.png`, width: canvas.width, height: canvas.height };
    return [cover, ...sheets];
  } finally {
    releaseScratch();
  }
}
