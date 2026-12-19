/*
 * Path measurement: exact bounds, arc length, evenly spaced samples with
 * tangents, and area centroid.
 */
import { createLruCache } from './lru.js';
import { flattenPath } from './flatten.js';
import { normalizePath } from './normalize.js';

const boundsCache = createLruCache(512);
const measureCache = createLruCache(256);
const MEASURE_TOLERANCE = 0.05;
const MAX_SAMPLES = 100_000;

/** Parameter values in (0, 1) where one axis of a cubic has a local extremum. */
function cubicExtrema(p0, p1, p2, p3) {
  // Derivative / 3 = a t² + b t + c
  const a = -p0 + 3 * p1 - 3 * p2 + p3;
  const b = 2 * (p0 - 2 * p1 + p2);
  const c = p1 - p0;
  const roots = [];
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) > 1e-12) roots.push(-c / b);
  } else {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      roots.push((-b + sq) / (2 * a), (-b - sq) / (2 * a));
    }
  }
  return roots.filter((t) => t > 0 && t < 1);
}

function cubicAt(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

/**
 * Exact axis-aligned bounds of the path geometry (curve extrema included, control points not).
 * @param {string} d
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function getPathBounds(d) {
  const hit = boundsCache.get(d);
  if (hit) return { ...hit };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (x, y) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (const subpath of normalizePath(d)) {
    add(subpath.start[0], subpath.start[1]);
    for (const seg of subpath.segments) {
      add(seg.to[0], seg.to[1]);
      if (seg.type !== 'C') continue;
      const xs = [seg.from[0], seg.c1[0], seg.c2[0], seg.to[0]];
      const ys = [seg.from[1], seg.c1[1], seg.c2[1], seg.to[1]];
      for (const t of cubicExtrema(...xs)) add(cubicAt(...xs, t), cubicAt(...ys, t));
      for (const t of cubicExtrema(...ys)) add(cubicAt(...xs, t), cubicAt(...ys, t));
    }
  }
  const bounds =
    minX === Infinity
      ? { x: 0, y: 0, width: 0, height: 0 }
      : { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  boundsCache.set(d, bounds);
  return { ...bounds };
}

/**
 * Arc-length table for a path. Closed subpaths include their closing segment.
 * @param {string} d
 * @returns {{ total: number, parts: Array<{ points: Array<[number, number]>, cum: Float64Array, start: number, length: number, closed: boolean }> }}
 */
export function getPathMeasure(d) {
  const hit = measureCache.get(d);
  if (hit) return hit;
  let total = 0;
  const parts = flattenPath(d, { tolerance: MEASURE_TOLERANCE })
    .filter((line) => line.points.length > 1)
    .map((line) => {
      const points = line.closed ? [...line.points, line.points[0]] : line.points;
      const cum = new Float64Array(points.length);
      for (let i = 1; i < points.length; i += 1) {
        cum[i] = cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      }
      const part = { points, cum, start: total, length: cum[cum.length - 1], closed: line.closed };
      total += part.length;
      return part;
    });
  const measure = { total, parts };
  measureCache.set(d, measure);
  return measure;
}

/** Total length of every subpath (closing segments included). @param {string} d */
export function getPathLength(d) {
  return getPathMeasure(d).total;
}

function locate(part, local) {
  const { cum, points } = part;
  const clamped = Math.max(0, Math.min(part.length, local));
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= clamped) lo = mid;
    else hi = mid;
  }
  const span = cum[hi] - cum[lo];
  const t = span > 0 ? (clamped - cum[lo]) / span : 0;
  const a = points[lo];
  const b = points[hi];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** Smooth tangent: central difference over ±h along the subpath (wrapping when closed). */
function tangentAt(part, local) {
  const h = Math.min(1, part.length / 4);
  let behind = local - h;
  let ahead = local + h;
  if (part.closed) {
    behind = ((behind % part.length) + part.length) % part.length;
    ahead %= part.length;
  }
  const a = locate(part, behind);
  const b = locate(part, ahead);
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

function partAt(measure, distance) {
  for (const part of measure.parts) {
    if (distance <= part.start + part.length + 1e-9) return part;
  }
  return measure.parts[measure.parts.length - 1];
}

/**
 * Point and tangent angle (radians) at a distance along the path.
 * @param {string} d
 * @param {number} distance clamped to [0, length]
 * @returns {{ x: number, y: number, angle: number, distance: number } | null} null for an empty path
 */
export function getPointAtLength(d, distance) {
  const measure = getPathMeasure(d);
  if (measure.parts.length === 0) return null;
  const clamped = Math.max(0, Math.min(measure.total, Number.isFinite(distance) ? distance : 0));
  const part = partAt(measure, clamped);
  const local = clamped - part.start;
  const [x, y] = locate(part, local);
  return { x, y, angle: tangentAt(part, local), distance: clamped };
}

/**
 * Evenly spaced samples along the path: distances start, start + spacing, … ≤ length.
 * Samples before 0 are skipped. Angles are tangent directions in radians (y down, clockwise positive).
 *
 * @param {string} d
 * @param {number} spacing distance between samples (> 0)
 * @param {{ start?: number }} [options]
 * @returns {Array<{ x: number, y: number, angle: number, distance: number }>}
 */
export function samplePath(d, spacing, { start = 0 } = {}) {
  if (!Number.isFinite(spacing) || spacing <= 0) throw new RangeError('samplePath spacing must be a positive number');
  const measure = getPathMeasure(d);
  if (measure.parts.length === 0) return [];
  const first = Number.isFinite(start) ? start : 0;
  const skip = first < 0 ? Math.ceil(-first / spacing) : 0;
  const count = Math.min(MAX_SAMPLES, Math.floor((measure.total - first) / spacing + 1e-9) + 1 - skip);
  const samples = [];
  for (let i = 0; i < count; i += 1) {
    const distance = first + (i + skip) * spacing;
    const part = partAt(measure, distance);
    const local = distance - part.start;
    const [x, y] = locate(part, local);
    samples.push({ x, y, angle: tangentAt(part, local), distance });
  }
  return samples;
}

/**
 * Area centroid of the filled path (subpaths with opposite winding subtract, like holes).
 * Falls back to the mean of the outline points for degenerate (zero-area) paths.
 * @param {string} d
 * @returns {[number, number]}
 */
export function getCentroid(d) {
  const lines = flattenPath(d, { tolerance: 0.25 });
  let area = 0;
  let cx = 0;
  let cy = 0;
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  for (const { points } of lines) {
    for (let i = 0; i < points.length; i += 1) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % points.length];
      const cross = x0 * y1 - x1 * y0;
      area += cross;
      cx += (x0 + x1) * cross;
      cy += (y0 + y1) * cross;
      sumX += x0;
      sumY += y0;
      count += 1;
    }
  }
  if (count === 0) return [0, 0];
  if (Math.abs(area) < 1e-9) return [sumX / count, sumY / count];
  return [cx / (3 * area), cy / (3 * area)];
}
