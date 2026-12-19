/*
 * Border band geometry. A ViewBorder path is the garment edge (or seam) the band
 * follows; `side` says which side of the path the band lies on, relative to the
 * direction of travel. The band frame runs from the outer edge (offset −0.5) to
 * the inner edge (+0.5). For left/right bands the path itself is the outer edge;
 * for centred bands the outer edge is on the right of travel.
 */
import { createLruCache, flattenPath, offsetPolyline, pointsToPathData } from '../geometry/index.js';

const cache = createLruCache(128);
const FLATTEN_TOLERANCE = 0.2;
const LOOP_WINDOW = 64;

/** +1 when the band's inner direction is the left normal of travel, −1 when it is the right. */
export function innerSign(side) {
  return side === 'right' ? -1 : 1;
}

/**
 * Signed left-offset from the path for a band-frame position.
 * @param {'left'|'center'|'right'} side
 * @param {number} width band width
 * @param {number} position −0.5 (outer edge) … 0.5 (inner edge)
 */
export function bandOffset(side, width, position) {
  if (side === 'left') return (position + 0.5) * width;
  if (side === 'right') return -(position + 0.5) * width;
  return position * width;
}

function segmentIntersection(a, b, c, d) {
  const rx = b[0] - a[0];
  const ry = b[1] - a[1];
  const sx = d[0] - c[0];
  const sy = d[1] - c[1];
  const denom = rx * sy - ry * sx;
  if (Math.abs(denom) < 1e-12) return null;
  const qx = c[0] - a[0];
  const qy = c[1] - a[1];
  const t = (qx * sy - qy * sx) / denom;
  const u = (qx * ry - qy * rx) / denom;
  if (t <= 1e-9 || t >= 1 - 1e-9 || u <= 1e-9 || u >= 1 - 1e-9) return null;
  return [a[0] + t * rx, a[1] + t * ry];
}

/**
 * Cut the small loops an offset curve forms where the path bends tighter than the offset
 * (the inside of a sharp curve). Only nearby segments are compared, so genuine distant
 * crossings are left alone.
 * @param {Array<[number, number]>} points
 */
export function removeLocalLoops(points) {
  const out = points.slice();
  let i = 0;
  while (i < out.length - 3) {
    let cut = false;
    const limit = Math.min(out.length - 1, i + LOOP_WINDOW);
    for (let j = i + 2; j < limit; j += 1) {
      const hit = segmentIntersection(out[i], out[i + 1], out[j], out[j + 1]);
      if (hit) {
        out.splice(i + 1, j - i, hit);
        cut = true;
        break;
      }
    }
    if (!cut) i += 1;
  }
  return out;
}

function polylineLength(points, closed) {
  let total = 0;
  const n = points.length;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % n];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

function buildSegment(points, closed, side, width) {
  const edge = (position) =>
    removeLocalLoops(offsetPolyline(points, bandOffset(side, width, position), { closed, miterLimit: 3 }));
  const centerline = edge(0);
  const outerEdge = edge(-0.5);
  const innerEdge = edge(0.5);
  return {
    closed,
    source: points,
    centerline,
    outerEdge,
    innerEdge,
    centerPath: pointsToPathData(centerline, closed),
    length: polylineLength(centerline, closed),
  };
}

function bandPathFor(segment) {
  const inner = [...segment.innerEdge].reverse();
  if (segment.closed) return `${pointsToPathData(segment.outerEdge, true)}${pointsToPathData(inner, true)}`;
  return pointsToPathData([...segment.outerEdge, ...inner], true);
}

/**
 * Geometry of a border band.
 * Every subpath of the border path becomes a segment (e.g. a pair of cuffs in one slot);
 * the top-level centerline / outerEdge / innerEdge are the first segment's, `length` is the total.
 *
 * @param {{ path: string, side?: 'left'|'center'|'right' }} viewBorder §5 ViewBorder
 * @param {number} width band width, garment units
 * @returns {{
 *   centerline: Array<[number, number]>, bandPath: string, length: number,
 *   outerEdge: Array<[number, number]>, innerEdge: Array<[number, number]>,
 *   segments: Array<{ closed: boolean, source: Array<[number, number]>, centerline: Array<[number, number]>,
 *     outerEdge: Array<[number, number]>, innerEdge: Array<[number, number]>, centerPath: string, length: number }>
 * }}
 */
export function buildBorderGeometry(viewBorder, width) {
  const path = typeof viewBorder?.path === 'string' ? viewBorder.path : '';
  const side = ['left', 'center', 'right'].includes(viewBorder?.side) ? viewBorder.side : 'center';
  const w = Number.isFinite(width) && width > 0 ? width : 0;
  const key = `${side}|${w}|${path}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const segments =
    w > 0
      ? flattenPath(path, { tolerance: FLATTEN_TOLERANCE })
          .filter((line) => line.points.length > 1)
          .map((line) => buildSegment(line.points, line.closed, side, w))
      : [];
  const first = segments[0];
  const geometry = {
    centerline: first?.centerline ?? [],
    outerEdge: first?.outerEdge ?? [],
    innerEdge: first?.innerEdge ?? [],
    bandPath: segments.map(bandPathFor).join(''),
    length: segments.reduce((sum, s) => sum + s.length, 0),
    segments,
  };
  cache.set(key, geometry);
  return geometry;
}
