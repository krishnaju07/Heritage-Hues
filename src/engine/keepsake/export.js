/*
 * Keepsake previews and downloads. The free digital tier is a branded PNG at
 * screen resolution; the print tier is 300 dpi with bleed and comes as a PNG
 * plus a print-ready PDF (crop marks, bleed), even while the UI keeps it
 * behind FEATURES.printReadyKeepsakes.
 */
import { PRINT_DPI } from '@/assets/keepsakes';
import { BRAND } from '@/config/brand.js';
import { CAPS } from '@/constants';
import { createCanvas } from '@/engine/canvas.js';
import { canvasToBlob, encodePdf } from '@/engine/export';
import { AppError, clamp } from '@/utils';
import { prepareKeepsakeAssets, throwIfAborted } from './assets.js';
import { getKeepsakeCanvasSize } from './layout.js';
import { withPngDpi } from './pngDpi.js';
import { renderKeepsake } from './render.js';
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
  const total = print ? 4 : 3;
  const report = (step, label) => onProgress?.({ step, total, label });

  throwIfAborted(signal);
  report(1, 'Preparing artwork');
  const assets = await prepareKeepsakeAssets(req, { resolvers, signal });

  report(2, 'Composing keepsake');
  const canvas = createCanvas(size.width, size.height);
  const { content } = renderKeepsake(canvas.getContext('2d'), { ...req, assets });
  throwIfAborted(signal);

  report(3, 'Saving image');
  const png = await canvasToBlob(canvas, 'image/png');
  const blob = print ? await withPngDpi(png, PRINT_DPI) : png;
  const naming = { title: content.title, format: req.format, template: req.template, tier: req.tier };
  const result = { blob, fileName: buildKeepsakeFileName({ ...naming, extension: 'png' }), width: size.width, height: size.height };
  if (!print) return result;

  throwIfAborted(signal);
  report(4, 'Building print PDF');
  const pdf = await encodePdf(
    [{ canvas, widthMm: req.format.widthMm, heightMm: req.format.heightMm, bleedMm: req.format.bleedMm, cropMarks: true, jpegQuality: 0.95 }],
    { title: `${content.title} — ${req.format.name}`, author: `${BRAND.product} ${BRAND.lockup}` },
  );
  return { ...result, pdf, pdfFileName: buildKeepsakeFileName({ ...naming, extension: 'pdf' }) };
}
