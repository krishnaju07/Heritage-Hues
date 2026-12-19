/*
 * Path2D objects (cached) and point-in-path hit testing. Hit tests use the
 * browser's Path2D with a shared 1 × 1 context; without Path2D (tests, workers
 * without canvas) they fall back to winding numbers on the flattened outline.
 */
import { createCanvas } from '../canvas.js';
import { createLruCache } from './lru.js';
import { flattenPath } from './flatten.js';

const path2dCache = createLruCache(512);
/** @type {CanvasRenderingContext2D | null | undefined} undefined = not created yet */
let hitContext;

/**
 * Cached Path2D for path data (browser only).
 * @param {string} d
 * @returns {Path2D}
 */
export function getPath2D(d) {
  if (typeof Path2D === 'undefined') throw new Error('Path2D is not available in this environment');
  const key = typeof d === 'string' ? d : '';
  let path = path2dCache.get(key);
  if (!path) {
    path = new Path2D(key);
    path2dCache.set(key, path);
  }
  return path;
}

function getHitContext() {
  if (hitContext === undefined) hitContext = createCanvas(1, 1).getContext('2d') ?? null;
  return hitContext;
}

/** Forget the shared hit-test context (after swapping the canvas factory in tests). */
export function resetHitContext() {
  hitContext = undefined;
}

/**
 * Winding-number test against polygons (every polyline is treated as closed, like a fill).
 * @param {Array<{ points: Array<[number, number]> }>} polygons
 * @param {number} x
 * @param {number} y
 * @param {'nonzero'|'evenodd'} [fillRule]
 */
export function isPointInPolygons(polygons, x, y, fillRule = 'nonzero') {
  let winding = 0;
  let crossings = 0;
  for (const { points } of polygons) {
    const n = points.length;
    if (n < 3) continue;
    for (let i = 0; i < n; i += 1) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % n];
      if (y0 <= y && y1 > y) {
        if ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0) > 0) {
          winding += 1;
          crossings += 1;
        }
      } else if (y0 > y && y1 <= y) {
        if ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0) < 0) {
          winding -= 1;
          crossings += 1;
        }
      }
    }
  }
  return fillRule === 'evenodd' ? crossings % 2 === 1 : winding !== 0;
}

/**
 * Is the point inside the filled path?
 * @param {string} d
 * @param {number} x
 * @param {number} y
 * @param {{ fillRule?: 'nonzero'|'evenodd' }} [options]
 */
export function isPointInPath(d, x, y, { fillRule = 'nonzero' } = {}) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  if (typeof Path2D !== 'undefined') {
    const ctx = getHitContext();
    // Stub contexts (tests, workers) may lack hit testing: use the polygon fallback there.
    if (ctx && typeof ctx.isPointInPath === 'function') return ctx.isPointInPath(getPath2D(d), x, y, fillRule);
  }
  return isPointInPolygons(flattenPath(d, { tolerance: 0.25 }), x, y, fillRule);
}
