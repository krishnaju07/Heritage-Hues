/*
 * Reduce parsed commands to subpaths made only of straight and cubic segments:
 * H/V → L, S → C (reflected control), Q/T → C (exact degree elevation), A → C.
 */
import { createLruCache } from './lru.js';
import { arcToCubics } from './arc.js';
import { parsePath } from './parse.js';

/**
 * @typedef {{ type: 'L', from: [number, number], to: [number, number] }
 *   | { type: 'C', from: [number, number], c1: [number, number], c2: [number, number], to: [number, number] }} Segment
 * @typedef {{ start: [number, number], segments: Segment[], closed: boolean }} Subpath
 */

const cache = createLruCache(512);

/** Quadratic control point → the equivalent cubic's two control points (exact). */
function quadToCubic(from, q, to) {
  return {
    c1: [from[0] + (2 / 3) * (q[0] - from[0]), from[1] + (2 / 3) * (q[1] - from[1])],
    c2: [to[0] + (2 / 3) * (q[0] - to[0]), to[1] + (2 / 3) * (q[1] - to[1])],
  };
}

/**
 * Normalise path data to subpaths of `L` and `C` segments in absolute coordinates.
 * Subpaths with no drawing segment (a lone moveto) are dropped. Results are cached; do not mutate.
 *
 * @param {string} d path data
 * @returns {Subpath[]}
 */
export function normalizePath(d) {
  if (typeof d !== 'string') return [];
  const hit = cache.get(d);
  if (hit) return hit;
  const result = buildSubpaths(parsePath(d));
  cache.set(d, result);
  return result;
}

function buildSubpaths(commands) {
  /** @type {Subpath[]} */
  const subpaths = [];
  /** @type {Subpath | null} */
  let current = null;
  let point = [0, 0];
  let start = [0, 0];
  let lastCubicControl = null;
  let lastQuadControl = null;

  const ensure = () => {
    if (!current) {
      current = { start: [start[0], start[1]], segments: [], closed: false };
      subpaths.push(current);
    }
    return current;
  };
  const line = (to) => {
    ensure().segments.push({ type: 'L', from: point, to });
    point = to;
  };
  const cubic = (c1, c2, to) => {
    ensure().segments.push({ type: 'C', from: point, c1, c2, to });
    point = to;
  };

  for (const { type, values: v } of commands) {
    let cubicControl = null;
    let quadControl = null;
    switch (type) {
      case 'M':
        point = [v[0], v[1]];
        start = point;
        current = null;
        break;
      case 'L':
        line([v[0], v[1]]);
        break;
      case 'H':
        line([v[0], point[1]]);
        break;
      case 'V':
        line([point[0], v[0]]);
        break;
      case 'C':
        cubic([v[0], v[1]], [v[2], v[3]], [v[4], v[5]]);
        cubicControl = [v[2], v[3]];
        break;
      case 'S': {
        const c1 = lastCubicControl ? [2 * point[0] - lastCubicControl[0], 2 * point[1] - lastCubicControl[1]] : point;
        cubic(c1, [v[0], v[1]], [v[2], v[3]]);
        cubicControl = [v[0], v[1]];
        break;
      }
      case 'Q':
      case 'T': {
        const q =
          type === 'Q'
            ? [v[0], v[1]]
            : lastQuadControl
              ? [2 * point[0] - lastQuadControl[0], 2 * point[1] - lastQuadControl[1]]
              : point;
        const to = type === 'Q' ? [v[2], v[3]] : [v[0], v[1]];
        const { c1, c2 } = quadToCubic(point, q, to);
        cubic(c1, c2, to);
        quadControl = q;
        break;
      }
      case 'A': {
        const to = [v[5], v[6]];
        const cubics = arcToCubics(point[0], point[1], v[0], v[1], v[2], v[3], v[4], to[0], to[1]);
        if (cubics === null) line(to);
        else for (const c of cubics) cubic([c[0], c[1]], [c[2], c[3]], [c[4], c[5]]);
        break;
      }
      case 'Z':
        if (current) {
          if (point[0] !== start[0] || point[1] !== start[1]) line(start);
          current.closed = true;
        }
        point = start;
        current = null;
        break;
      default:
        break;
    }
    lastCubicControl = cubicControl;
    lastQuadControl = quadControl;
  }
  return subpaths.filter((s) => s.segments.length > 0);
}
