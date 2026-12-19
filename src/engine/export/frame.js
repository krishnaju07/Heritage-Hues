/*
 * exportFrame: a keepsake "frame" (a GarmentDef with kind 'frame', a keepsake
 * format and the frame rectangle `bounds` in artboard units) rendered through
 * the garment compositor and cropped to its rectangle, at exactly the format's
 * pixel size: the digital size, or for print the 300 dpi size with 3 mm bleed
 * on every side (the field is rendered that much past the bounds), with a
 * print-ready PDF (bleed, crop marks) alongside.
 *
 * Cooperative like every export: the render yields to the browser, progress
 * moves per region / band / overlay, and an abort rejects with AppError
 * 'export/aborted'.
 */
import { getKeepsakeFormat, MM_PER_INCH, PRINT_DPI } from '@/assets/keepsakes';
import { BRAND } from '@/config/brand.js';
import { ARTBOARD, CAPS, VIEWS } from '@/constants';
import { context2d, newCanvas, releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { countRenderSteps, MAX_RENDER_SCALE, prepareGarmentAssets, renderGarmentAsync, resolveStageColor } from '@/engine/garment';
import { withPngDpi } from '@/engine/keepsake/pngDpi.js';
import { AppError } from '@/utils/errors.js';
import { slugify } from '@/utils/ids.js';
import { canvasToBlob } from './blob.js';
import { encodePdf } from './pdf.js';
import { createProgress } from './progress.js';
import { chooseSignatureInk, ensureSignatureFont, normalizeSignature, paintSignatureLine } from './signature.js';
import { assertExportSize } from './validate.js';

export const FRAME_TIERS = Object.freeze(['digital', 'print']);

const invalid = (message) => new AppError('export/invalid-request', message);

const isRect = (r) =>
  r && typeof r === 'object' && [r.x, r.y, r.width, r.height].every(Number.isFinite) && r.width > 0 && r.height > 0;

/**
 * Pixel geometry of a frame export (pure).
 * The trim (the frame rectangle) is fitted to the format's trim pixels — they share an aspect, so
 * `bounds` maps onto them exactly; with a different aspect the largest format-shaped rectangle inside
 * the bounds is used, centred. The output (trim + bleed for print) is that rectangle grown by the bleed.
 *
 * @param {{ x: number, y: number, width: number, height: number }} bounds  frame rectangle, artboard units
 * @param {object} format  KeepsakeFormat
 * @param {'digital'|'print'} tier
 * @returns {{ width: number, height: number, scale: number, bleedPx: number,
 *   field: { x: number, y: number, width: number, height: number },
 *   source: { x: number, y: number }, render: { width: number, height: number } }}
 *   width × height = output px; scale = render px per artboard unit; field = the artboard rect the
 *   output shows (bounds + bleed); source = integer px origin of the field in the render;
 *   render = size of the full artboard render at that scale
 */
export function planFrameExport(bounds, format, tier = 'digital') {
  const print = tier === 'print';
  const size = print ? format.print : format.digital;
  const trimWidth = print ? (format.widthMm / MM_PER_INCH) * PRINT_DPI : size.width;
  const trimHeight = print ? (format.heightMm / MM_PER_INCH) * PRINT_DPI : size.height;
  const scale = Math.max(trimWidth / bounds.width, trimHeight / bounds.height);
  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + bounds.height / 2;
  const field = { x: cx - size.width / (2 * scale), y: cy - size.height / (2 * scale), width: size.width / scale, height: size.height / scale };
  return {
    width: size.width,
    height: size.height,
    scale,
    bleedPx: print ? (size.width - trimWidth) / 2 : 0,
    field,
    // Copy whole pixels 1:1 (no resampling): the origin snaps to the render's pixel grid (< 1 px).
    source: { x: Math.round(cx * scale - size.width / 2), y: Math.round(cy * scale - size.height / 2) },
    render: { width: Math.round(ARTBOARD.width * scale), height: Math.round(ARTBOARD.height * scale) },
  };
}

/** Validate and normalise a frame export request. */
export function validateFrameRequest({ project, garment, viewId = 'front', formatId, tier = 'digital', signature } = {}) {
  if (!project || typeof project !== 'object' || !project.regions) throw invalid('This design could not be read.');
  if (!garment || typeof garment !== 'object' || !garment.views) throw invalid('This frame is not available.');
  if (garment.kind !== 'frame') throw invalid('Only keepsake frames can be exported this way.');
  if (!isRect(garment.bounds)) throw invalid('This frame has no frame rectangle to export.');
  const id = formatId ?? garment.keepsakeFormatId;
  const format = typeof id === 'string' ? getKeepsakeFormat(id) : null;
  if (!format) throw invalid('That keepsake format is not available.');
  if (!FRAME_TIERS.includes(tier)) throw invalid('That keepsake quality is not available.');
  if (tier === 'print' && !format.print) throw invalid(`${format.name} is a screen keepsake and has no print version.`);
  if (!VIEWS.includes(viewId) || !garment.views[viewId]) throw invalid('This frame view is not available.');
  return { project, garment, viewId, format, tier, signature: normalizeSignature(signature) };
}

/**
 * Where the signature sits on a frame export (px): a slim band at the foot of the trim, inside the
 * safe area (bleed excluded, plus a margin), sized from the trim's short side so it reads the same on
 * a 600 × 1800 bookmark and a 1290 × 2796 wallpaper.
 * @returns {{ band: { x: number, y: number, width: number, height: number }, px: number, markSize: number }}
 */
export function planFrameSignature(plan) {
  const trim = { x: plan.bleedPx, y: plan.bleedPx, width: plan.width - plan.bleedPx * 2, height: plan.height - plan.bleedPx * 2 };
  const short = Math.min(trim.width, trim.height);
  const margin = short * 0.045;
  const px = Math.max(9, short * 0.026);
  const markSize = short * 0.035;
  const height = Math.max(markSize, px * 1.25) + px * 0.7;
  return {
    band: { x: trim.x + margin, y: trim.y + trim.height - margin - height, width: trim.width - margin * 2, height },
    px,
    markSize,
  };
}

/** Draw the signature onto a frame export, inked for contrast with the field under it. */
async function signFrame(ctx, plan, signature) {
  await ensureSignatureFont();
  const { band, px, markSize } = planFrameSignature(plan);
  const sample = ctx.getImageData(Math.floor(band.x), Math.floor(band.y), Math.max(1, Math.ceil(band.width)), Math.max(1, Math.ceil(band.height)));
  const { ink, pill } = chooseSignatureInk(sample.data);
  return paintSignatureLine(ctx, signature, band, { px, markSize, ink, pill });
}

/**
 * Export a keepsake frame at exactly its format's pixel size.
 * @param {{ project: object, garment: object, viewId?: 'front'|'back', formatId?: string, tier?: 'digital'|'print',
 *   signature?: { text: string, mark?: object } }} request
 *        formatId defaults to garment.keepsakeFormatId; signature (BRAND.keepsakeSignature + DOOR_MARK) is drawn at
 *        the foot of the frame, inside the safe area
 * @param {{ resolvers: object, onProgress?: (p: { step: number, total: number, label: string }) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<{ blob: Blob, width: number, height: number, fileName: string, pdf?: Blob, pdfFileName?: string }>}
 */
export async function exportFrame(request, { resolvers, onProgress, signal } = {}) {
  const req = validateFrameRequest(request);
  const { project, garment, viewId, format, tier, signature } = req;
  const print = tier === 'print';
  const plan = planFrameExport(garment.bounds, format, tier);
  assertExportSize(plan.width, plan.height);
  if (plan.scale > MAX_RENDER_SCALE || plan.render.width * plan.render.height > CAPS.maxExportPixels) {
    throw new AppError('export/too-large', 'This frame is too small on the artboard to export at that size.');
  }
  const total = 3 + countRenderSteps(project, garment, viewId) + 1 + (print ? 1 : 0) + (signature ? 1 : 0);
  const progress = createProgress(onProgress, signal, total);
  progress.advance('Checking the export');

  let output = null;
  try {
    await progress.step('Preparing the frame');
    const assets = await prepareGarmentAssets(project, garment, viewId, { scale: plan.scale, resolvers });
    progress.check();
    const render = newCanvas(plan.render.width, plan.render.height);
    try {
      await renderGarmentAsync(
        context2d(render),
        { project, garment, viewId, scale: plan.scale, assets },
        { scheduler: progress.renderScheduler('Frame') },
      );
      await progress.step('Cropping to the frame');
      output = newCanvas(plan.width, plan.height);
      const ctx = context2d(output);
      // Bleed past the artboard edge shows the stage colour rather than a transparent gap.
      const stage = resolveStageColor(project);
      if (stage) {
        ctx.fillStyle = stage;
        ctx.fillRect(0, 0, plan.width, plan.height);
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(render, plan.source.x, plan.source.y, plan.width, plan.height, 0, 0, plan.width, plan.height);
    } finally {
      releaseCanvas(render);
    }
    if (signature) {
      await progress.step('Signing the frame');
      await signFrame(context2d(output), plan, signature);
      progress.check();
    }

    await progress.step('Saving the PNG');
    const png = await canvasToBlob(output, 'image/png');
    const blob = print ? await withPngDpi(png, PRINT_DPI) : png;
    progress.check();
    const base = `${slugify(project.name || garment.name || 'frame', 'frame')}-${format.id}${print ? '-print' : ''}`;
    const result = { blob, width: plan.width, height: plan.height, fileName: `${base}.png` };
    if (!print) return result;

    await progress.step('Building the print PDF');
    const pdf = await encodePdf(
      [{ canvas: output, widthMm: format.widthMm, heightMm: format.heightMm, bleedMm: format.bleedMm, cropMarks: true, jpegQuality: 0.95 }],
      { title: `${project.name || garment.name || 'Frame'} — ${format.name}`, author: `${BRAND.product} ${BRAND.lockup}` },
    );
    progress.check();
    return { ...result, pdf, pdfFileName: `${base}.pdf` };
  } finally {
    releaseCanvas(output);
  }
}
