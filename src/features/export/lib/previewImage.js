import { canvasToBlob } from '@/engine/export';
import { readPngSize } from './png.js';

const isCanvas = (value) =>
  (typeof HTMLCanvasElement !== 'undefined' && value instanceof HTMLCanvasElement) ||
  (typeof OffscreenCanvas !== 'undefined' && value instanceof OffscreenCanvas);

/**
 * Normalise whatever a renderer returns (a canvas, a PNG blob, or an export result
 * `{ blob, width, height }`) into a displayable `{ blob, width, height }`.
 * @param {unknown} output
 * @returns {Promise<{ blob: Blob, width: number, height: number }>}
 */
export async function toPreviewImage(output) {
  if (isCanvas(output)) {
    return { blob: await canvasToBlob(output, 'image/png'), width: output.width, height: output.height };
  }
  if (output && isCanvas(output.canvas)) return toPreviewImage(output.canvas);
  const blob = output instanceof Blob ? output : output?.blob;
  if (!(blob instanceof Blob)) throw new TypeError('Preview renderer returned no image.');
  if (output?.width > 0 && output?.height > 0) return { blob, width: output.width, height: output.height };
  const size = (await readPngSize(blob)) ?? { width: 0, height: 0 };
  return { blob, ...size };
}
