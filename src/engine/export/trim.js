/*
 * Trimming an export to its visible content (garment-only export).
 */
import { runSteps } from '@/engine/cooperative.js';
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { AppError } from '@/utils/errors.js';

/** Pixels read back per band while scanning for content (a 4× canvas is read in ~40 bands). */
const TRIM_BAND_PIXELS = 700_000;

/**
 * Bounds of pixels whose alpha is above `threshold` (pure).
 * @param {Uint8ClampedArray} data RGBA
 * @param {number} width
 * @param {number} height
 * @param {number} [threshold] 0…254
 * @returns {{ x: number, y: number, width: number, height: number } | null}
 */
export function findContentBounds(data, width, height, threshold = 0) {
  const rowHasContent = (y) => {
    for (let x = 0, i = y * width * 4 + 3; x < width; x += 1, i += 4) if (data[i] > threshold) return true;
    return false;
  };
  let top = 0;
  while (top < height && !rowHasContent(top)) top += 1;
  if (top === height) return null;
  let bottom = height - 1;
  while (bottom > top && !rowHasContent(bottom)) bottom -= 1;
  let left = width;
  let right = -1;
  for (let y = top; y <= bottom; y += 1) {
    const row = y * width * 4 + 3;
    for (let x = 0; x < left; x += 1) {
      if (data[row + x * 4] > threshold) {
        left = x;
        break;
      }
    }
    for (let x = width - 1; x > right; x -= 1) {
      if (data[row + x * 4] > threshold) {
        right = x;
        break;
      }
    }
  }
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/**
 * Step generator of trimToContent (engine/cooperative.js). The canvas is read back and scanned in
 * bands of rows (a tick after each), which gives exactly the bounds of one full scan: rows without
 * content add nothing to the left / right extremes.
 * @param {HTMLCanvasElement|OffscreenCanvas} canvas
 * @param {number} [padding] px
 * @param {{ bandPixels?: number }} [options]
 * @returns {Generator<null, HTMLCanvasElement|OffscreenCanvas>}
 */
export function* trimToContentSteps(canvas, padding = 0, { bandPixels = TRIM_BAND_PIXELS } = {}) {
  const pad = Math.max(0, Math.round(Number(padding) || 0));
  const ctx = context2d(canvas, { readback: true });
  const { width, height } = canvas;
  const band = Math.max(1, Math.floor(bandPixels / Math.max(1, width)));
  let top = -1;
  let bottom = -1;
  let left = width;
  let right = -1;
  for (let y0 = 0; y0 < height; y0 += band) {
    const rows = Math.min(band, height - y0);
    const found = findContentBounds(ctx.getImageData(0, y0, width, rows).data, width, rows, 2);
    if (found) {
      if (top < 0) top = y0 + found.y;
      bottom = y0 + found.y + found.height - 1;
      left = Math.min(left, found.x);
      right = Math.max(right, found.x + found.width - 1);
    }
    yield null;
  }
  if (top < 0) throw new AppError('export/empty', 'There is nothing visible to export. Show at least one piece of the garment.');
  const bounds = { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
  const out = newCanvas(bounds.width + pad * 2, bounds.height + pad * 2);
  context2d(out).drawImage(canvas, bounds.x, bounds.y, bounds.width, bounds.height, pad, pad, bounds.width, bounds.height);
  return out;
}

/**
 * Copy of the canvas cropped to its non-transparent content plus `padding` px on every side.
 * @param {HTMLCanvasElement|OffscreenCanvas} canvas
 * @param {number} [padding] px
 * @returns {HTMLCanvasElement|OffscreenCanvas}
 */
export function trimToContent(canvas, padding = 0) {
  return runSteps(trimToContentSteps(canvas, padding));
}
