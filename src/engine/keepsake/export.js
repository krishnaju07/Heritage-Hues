/*
 * Keepsake previews and downloads. The free digital tier is a branded PNG at
 * screen resolution; the print tier is 300 dpi with bleed and comes as a PNG
 * plus a print-ready PDF (crop marks, bleed), even while the UI keeps it
 * behind FEATURES.printReadyKeepsakes.
 *
 * Both are cooperative (engine/cooperative.js): garment plates render through
 * renderGarmentAsync and export slots are painted one step at a time, so the
 * page stays responsive, progress moves per region / slot, and an abort
 * rejects with AppError 'export/aborted' promptly.
 */
import { PRINT_DPI } from '@/assets/keepsakes';
import { BRAND } from '@/config/brand.js';
import { CAPS } from '@/constants';
import { createCanvas } from '@/engine/canvas.js';
import { createScheduler, runStepsCooperatively } from '@/engine/cooperative.js';
import { canvasToBlob, createProgress, encodePdf } from '@/engine/export';
import { releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { countRenderSteps } from '@/engine/garment';
import { createResolvers } from '@/engine/motif';
import { AppError, clamp } from '@/utils';
import { planKeepsakeAssets, prepareKeepsakeAssets, throwIfAborted } from './assets.js';
import { resolveKeepsakeContent } from './content.js';
import { getKeepsakeCanvasSize, resolveKeepsakeLayout } from './layout.js';
import { withPngDpi } from './pngDpi.js';
import { keepsakeSteps, paintedSlots, renderKeepsake } from './render.js';
import { buildKeepsakeFileName, normalizeKeepsakeRequest } from './request.js';

/** Widest preview the engine will draw (device px). */
export const KEEPSAKE_PREVIEW_MAX_WIDTH = 2400;

/**
 * Render a keepsake preview at a width (device px).
 * @param {import('./request.js').KeepsakeRequest} request
 * @param {{ width?: number, resolvers?: object, canvas?: HTMLCanvasElement, signal?: AbortSignal }} [options]
 *        canvas: draw into this canvas (it is resized) instead of a new one
 * @returns {Promise<HTMLCanvasElement | OffscreenCanvas>}
 */
export async function renderKeepsakePreview(request, { width = 480, resolvers, canvas, signal } = {}) {
  const req = normalizeKeepsakeRequest(request);
  const size = getKeepsakeCanvasSize(req.format, req.tier, clamp(Math.round(Number(width) || 480), 16, KEEPSAKE_PREVIEW_MAX_WIDTH));
  const assets = await prepareKeepsakeAssets(req, { resolvers, width: size.width, signal });
  throwIfAborted(signal);
  // The garment plates are the heavy part: render them cooperatively, then paint the card in one go.
  await assets.prerenderGarments(createScheduler({ signal }));
  const target = canvas ?? createCanvas(size.width, size.height);
  if (target.width !== size.width) target.width = size.width;
  if (target.height !== size.height) target.height = size.height;
  renderKeepsake(target.getContext('2d'), { ...req, assets });
  return target;
}

/**
 * Export a keepsake at full resolution.
 * @param {import('./request.js').KeepsakeRequest} request
 * @param {{ resolvers?: object, onProgress?: (p: { step: number, total: number, label: string }) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<{ blob: Blob, fileName: string, width: number, height: number, pdf?: Blob, pdfFileName?: string }>}
 */
export async function exportKeepsake(request, { resolvers, onProgress, signal } = {}) {
  const req = normalizeKeepsakeRequest(request);
  const size = getKeepsakeCanvasSize(req.format, req.tier);
  if (size.width * size.height > CAPS.maxExportPixels) {
    throw new AppError('export/too-large', 'This keepsake is too large to export on this device.');
  }
  const print = req.tier === 'print';
  const res = resolvers ?? createResolvers();
  // Every step is known up front: preparing, each garment plate's render units, each slot, saving (+ PDF).
  const layout = resolveKeepsakeLayout(req.format, req.template, { ...size, tier: req.tier, options: req.options, signed: Boolean(req.signature) });
  const plan = planKeepsakeAssets(layout, resolveKeepsakeContent({ ...req, resolvers: res }), req, res);
  const plateSteps = [...plan.garments.keys()].reduce((sum, view) => sum + countRenderSteps(req.project, req.garment, view), 0);
  const total = 1 + plateSteps + paintedSlots(layout).length + 1 + (print ? 1 : 0);
  const progress = createProgress(onProgress, signal, total);

  progress.advance('Preparing artwork');
  const assets = await prepareKeepsakeAssets(req, { resolvers: res, signal });
  await assets.prerenderGarments(progress.renderScheduler('Garment'));

  const canvas = createCanvas(size.width, size.height);
  try {
    const { content } = await runStepsCooperatively(keepsakeSteps(canvas.getContext('2d'), { ...req, assets }), progress.renderScheduler());
    await progress.step('Saving image');
    const png = await canvasToBlob(canvas, 'image/png');
    const blob = print ? await withPngDpi(png, PRINT_DPI) : png;
    progress.check();
    const naming = { title: content.title, format: req.format, template: req.template, tier: req.tier };
    const result = { blob, fileName: buildKeepsakeFileName({ ...naming, extension: 'png' }), width: size.width, height: size.height };
    if (!print) return result;

    await progress.step('Building print PDF');
    const pdf = await encodePdf(
      [{ canvas, widthMm: req.format.widthMm, heightMm: req.format.heightMm, bleedMm: req.format.bleedMm, cropMarks: true, jpegQuality: 0.95 }],
      { title: `${content.title} — ${req.format.name}`, author: `${BRAND.product} ${BRAND.lockup}` },
    );
    progress.check();
    return { ...result, pdf, pdfFileName: buildKeepsakeFileName({ ...naming, extension: 'pdf' }) };
  } finally {
    releaseCanvas(canvas);
    assets.release();
  }
}
