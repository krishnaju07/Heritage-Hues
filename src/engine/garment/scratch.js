/*
 * Reusable scratch canvases for region-sized compositing. Reuse avoids a
 * canvas allocation per region per frame; very large requests (4× exports)
 * get a one-off canvas so the pool never pins hundreds of megabytes.
 *
 * Synchronous renders share one module-level pool. A cooperative render
 * (exports) yields to the browser between steps, and a live editor render may
 * run during that yield, so it takes a private pool of its own (createScratchPool)
 * and releases it when it finishes.
 */
import { context2d, newCanvas, releaseCanvas } from '@/engine/fabric/canvasKit.js';

const POOL_LIMIT = 6_000_000; // pixels a pooled scratch may grow to

/**
 * @typedef {object} ScratchPool
 * @property {(name: string, width: number, height: number) => { canvas: any, ctx: CanvasRenderingContext2D, oneOff: boolean }} acquire
 *   a cleared, CPU-readable canvas of at least width × height, identity transform. `oneOff` canvases
 *   (above the pool limit) belong to the caller, who may release them once used.
 * @property {() => void} release  free every pooled canvas
 */

/** @returns {ScratchPool} */
export function createScratchPool() {
  const pool = new Map();
  return {
    acquire(name, width, height) {
      const w = Math.max(1, Math.ceil(width));
      const h = Math.max(1, Math.ceil(height));
      let canvas = pool.get(name);
      if (!canvas || canvas.width < w || canvas.height < h) {
        const nextW = Math.max(w, canvas?.width ?? 0);
        const nextH = Math.max(h, canvas?.height ?? 0);
        if (nextW * nextH > POOL_LIMIT) {
          const oneOff = newCanvas(w, h);
          return { canvas: oneOff, ctx: context2d(oneOff, { readback: true }), oneOff: true };
        }
        if (canvas) releaseCanvas(canvas);
        canvas = newCanvas(nextW, nextH);
        context2d(canvas, { readback: true });
        pool.set(name, canvas);
      }
      const ctx = context2d(canvas, { readback: true });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      return { canvas, ctx, oneOff: false };
    },
    release() {
      for (const canvas of pool.values()) releaseCanvas(canvas);
      pool.clear();
    },
  };
}

const shared = createScratchPool();

/** The pool synchronous renders share. */
export const sharedScratchPool = shared;

/**
 * A cleared, CPU-readable canvas of at least width × height from the shared pool.
 * @param {string} name  pool slot ('region', 'border', 'mask'…)
 */
export function acquireScratch(name, width, height) {
  return shared.acquire(name, width, height);
}

/** Free pooled scratch canvases (after large exports). */
export function releaseScratch() {
  shared.release();
}

/**
 * Integer pixel rectangle covering garment bounds (plus a margin), clipped to the canvas.
 * @returns {{ x: number, y: number, width: number, height: number } | null}
 */
export function pixelRect(bounds, scale, margin, canvasWidth, canvasHeight) {
  const x0 = Math.max(0, Math.floor((bounds.x - margin) * scale));
  const y0 = Math.max(0, Math.floor((bounds.y - margin) * scale));
  const x1 = Math.min(canvasWidth, Math.ceil((bounds.x + bounds.width + margin) * scale));
  const y1 = Math.min(canvasHeight, Math.ceil((bounds.y + bounds.height + margin) * scale));
  if (x1 <= x0 || y1 <= y0) return null;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}
