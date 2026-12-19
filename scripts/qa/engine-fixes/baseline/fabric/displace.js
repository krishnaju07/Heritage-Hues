/* BASELINE (QA only): src/engine/fabric/displace.js as it was before engine-fixes. */
import { cloneCanvas, context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { remapPixels } from '@/engine/fabric/remap.js';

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

export function displaceContextRect(ctx, width, height, grid, amount, { scale, originX = 0, originY = 0, gridX = 0, gridY = 0, rowSpans = null }) {
  const k = Math.min(1, Math.max(0, Number(amount) || 0));
  if (!grid || k === 0 || width <= 0 || height <= 0) return 0;
  const input = ctx.getImageData(0, 0, width, height);
  const output = ctx.createImageData(width, height);
  output.data.set(input.data);
  const moved = remapPixels(input.data, output.data, width, height, grid, {
    scale,
    amount: k,
    originX: originX - gridX,
    originY: originY - gridY,
    rowSpans,
  });
  if (moved > 0) ctx.putImageData(output, 0, 0);
  return moved;
}

export function createScratch(width, height) {
  const canvas = newCanvas(width, height);
  context2d(canvas, { readback: true });
  return canvas;
}
