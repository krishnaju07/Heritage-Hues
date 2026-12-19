/*
 * Adaptive flattening of normalised paths into polylines. Cubics are split with
 * de Casteljau until Willcocks' flatness bound guarantees the polyline stays
 * within `tolerance` of the true curve.
 */
import { createLruCache } from './lru.js';
import { normalizePath } from './normalize.js';

/** @typedef {{ points: Array<[number, number]>, closed: boolean }} Polyline */

const MAX_DEPTH = 18;
const cache = createLruCache(384);

function flattenCubic(x0, y0, x1, y1, x2, y2, x3, y3, limit, out, depth) {
  let ux = 3 * x1 - 2 * x0 - x3;
  let uy = 3 * y1 - 2 * y0 - y3;
  let vx = 3 * x2 - x0 - 2 * x3;
  let vy = 3 * y2 - y0 - 2 * y3;
  ux *= ux;
  uy *= uy;
  vx *= vx;
  vy *= vy;
  if (Math.max(ux, vx) + Math.max(uy, vy) <= limit || depth >= MAX_DEPTH) {
    out.push([x3, y3]);
    return;
  }
  const x01 = (x0 + x1) / 2;
  const y01 = (y0 + y1) / 2;
  const x12 = (x1 + x2) / 2;
  const y12 = (y1 + y2) / 2;
  const x23 = (x2 + x3) / 2;
  const y23 = (y2 + y3) / 2;
  const xa = (x01 + x12) / 2;
  const ya = (y01 + y12) / 2;
  const xb = (x12 + x23) / 2;
  const yb = (y12 + y23) / 2;
  const xm = (xa + xb) / 2;
  const ym = (ya + yb) / 2;
  flattenCubic(x0, y0, x01, y01, xa, ya, xm, ym, limit, out, depth + 1);
  flattenCubic(xm, ym, xb, yb, x23, y23, x3, y3, limit, out, depth + 1);
}

function samePoint(a, b) {
  return Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
}

/**
 * Flatten path data into polylines (one per subpath).
 * Closed subpaths do not repeat their first point at the end. Results are cached; do not mutate.
 *
 * @param {string} d path data
 * @param {{ tolerance?: number }} [options] maximum distance between curve and polyline (garment units)
 * @returns {Polyline[]}
 */
export function flattenPath(d, { tolerance = 0.5 } = {}) {
  const tol = Number.isFinite(tolerance) ? Math.min(100, Math.max(0.001, tolerance)) : 0.5;
  const key = `${tol}|${d}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const limit = 16 * tol * tol;
  const result = normalizePath(d).map((subpath) => {
    /** @type {Array<[number, number]>} */
    const raw = [[subpath.start[0], subpath.start[1]]];
    for (const seg of subpath.segments) {
      if (seg.type === 'L') raw.push([seg.to[0], seg.to[1]]);
      else {
        const { from, c1, c2, to } = seg;
        flattenCubic(from[0], from[1], c1[0], c1[1], c2[0], c2[1], to[0], to[1], limit, raw, 0);
      }
    }
    const points = raw.filter((p, i) => i === 0 || !samePoint(p, raw[i - 1]));
    if (subpath.closed && points.length > 1 && samePoint(points[0], points[points.length - 1])) points.pop();
    return { points, closed: subpath.closed };
  });
  cache.set(key, result);
  return result;
}
