/* BASELINE (QA only): src/engine/garment/scratch.js as it was before engine-fixes. */
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';

const POOL_LIMIT = 6_000_000; // pixels a pooled scratch may grow to
const pool = new Map();

export function acquireScratch(name, width, height) {
  const w = Math.max(1, Math.ceil(width));
  const h = Math.max(1, Math.ceil(height));
  let canvas = pool.get(name);
  if (!canvas || canvas.width < w || canvas.height < h) {
    const nextW = Math.max(w, canvas?.width ?? 0);
    const nextH = Math.max(h, canvas?.height ?? 0);
    if (nextW * nextH > POOL_LIMIT) {
      const oneOff = newCanvas(w, h);
      return { canvas: oneOff, ctx: context2d(oneOff, { readback: true }) };
    }
    canvas = newCanvas(nextW, nextH);
    context2d(canvas, { readback: true });
    pool.set(name, canvas);
  }
  const ctx = context2d(canvas, { readback: true });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, w, h);
  return { canvas, ctx };
}

export function releaseScratch() {
  pool.clear();
}

export function pixelRect(bounds, scale, margin, canvasWidth, canvasHeight) {
  const x0 = Math.max(0, Math.floor((bounds.x - margin) * scale));
  const y0 = Math.max(0, Math.floor((bounds.y - margin) * scale));
  const x1 = Math.min(canvasWidth, Math.ceil((bounds.x + bounds.width + margin) * scale));
  const y1 = Math.min(canvasHeight, Math.ceil((bounds.y + bounds.height + margin) * scale));
  if (x1 <= x0 || y1 <= y0) return null;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}
