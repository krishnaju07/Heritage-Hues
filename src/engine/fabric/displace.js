/*
 * displaceCanvas: bends printed artwork along the fold field so prints follow
 * the cloth (ARCHITECTURE §8.6). The silhouette is not moved: callers clip the
 * displaced artwork to its region afterwards, so outlines stay crisp.
 */
import { runSteps } from '../cooperative.js';
import { cloneCanvas, context2d, newCanvas } from './canvasKit.js';
import { remapPixels } from './remap.js';

/** Pixels remapped between two chances to yield (a band of rows: a few tens of ms at most). */
const BAND_PIXELS = 600_000;

/**
 * @param {HTMLCanvasElement|OffscreenCanvas} source  artwork at `field.scale` px per garment unit
 * @param {ReturnType<import('./foldField.js').getFoldField>} field
 * @param {number} amount   0…1 (project.realism.folds); 0 returns an unchanged copy
 * @param {{ originX?: number, originY?: number, inPlace?: boolean }} [options]
 *        origin = garment position of the source's top-left corner (for region-sized canvases);
 *        inPlace writes back into `source` (only for canvases the caller owns)
 * @returns {HTMLCanvasElement|OffscreenCanvas}
 */
export function displaceCanvas(source, field, amount, { originX = 0, originY = 0, inPlace = false } = {}) {
  if (!source) throw new TypeError('displaceCanvas: a source canvas is required');
  const k = Math.min(1, Math.max(0, Number(amount) || 0));
  const target = inPlace ? source : cloneCanvas(source, { readback: true });
  if (!field || field.empty || !(field.maxDisplacement > 0) || k === 0) return target;
  const { width, height } = target;
  const ctx = context2d(target, { readback: true });
  const input = ctx.getImageData(0, 0, width, height);
  const output = ctx.createImageData(width, height);
  output.data.set(input.data);
  const moved = remapPixels(input.data, output.data, width, height, field, {
    scale: field.scale,
    amount: k,
    originX,
    originY,
  });
  if (moved > 0) ctx.putImageData(output, 0, 0);
  return target;
}

/**
 * Displace the top-left `width × height` pixels of a (readback) context in place.
 * `grid` may be the field itself or a sub-grid (same cell size) whose first cell
 * sits at garment (gridX, gridY). `rowSpans` limits each row to the pixels that matter.
 * @returns {number} pixels moved
 */
export function displaceContextRect(ctx, width, height, grid, amount, options) {
  return runSteps(displaceContextRectSteps(ctx, width, height, grid, amount, options));
}

/**
 * Step generator of displaceContextRect (engine/cooperative.js): a tick between bands of rows,
 * so a cooperative render can hand the main thread back during one large displacement.
 * @returns {Generator<null, number>} pixels moved
 */
export function* displaceContextRectSteps(ctx, width, height, grid, amount, { scale, originX = 0, originY = 0, gridX = 0, gridY = 0, rowSpans = null }) {
  const k = Math.min(1, Math.max(0, Number(amount) || 0));
  if (!grid || k === 0 || width <= 0 || height <= 0) return 0;
  const input = ctx.getImageData(0, 0, width, height);
  const output = ctx.createImageData(width, height);
  output.data.set(input.data);
  const options = { scale, amount: k, originX: originX - gridX, originY: originY - gridY, rowSpans };
  const band = Math.max(1, Math.floor(BAND_PIXELS / width));
  let moved = 0;
  for (let row = 0; row < height; row += band) {
    yield null;
    moved += remapPixels(input.data, output.data, width, height, grid, { ...options, rowStart: row, rowEnd: row + band });
  }
  yield null;
  if (moved > 0) ctx.putImageData(output, 0, 0);
  return moved;
}

/** Scratch canvas for region-sized displacement work (owned by the caller). */
export function createScratch(width, height) {
  const canvas = newCanvas(width, height);
  context2d(canvas, { readback: true });
  return canvas;
}
