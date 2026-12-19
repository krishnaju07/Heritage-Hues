/*
 * Polyline offsetting with mitred joins (bevelled past the mitre limit), plus
 * the helpers that turn point lists back into path data.
 */

function dedupe(points) {
  const out = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || Math.abs(last[0] - p[0]) > 1e-9 || Math.abs(last[1] - p[1]) > 1e-9) out.push(p);
  }
  return out;
}

/** Unit left normal of a→b (left of travel, y down): (dy, −dx). */
function leftNormal(a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return [dy / len, -dx / len];
}

/**
 * Offset a polyline sideways. Positive distance = left of the direction of travel.
 * Joins are mitred; when the mitre would exceed `miterLimit` × |distance| the join is bevelled
 * (two points), so sharp corners never spike.
 *
 * @param {Array<[number, number]>} points
 * @param {number} distance
 * @param {{ closed?: boolean, miterLimit?: number }} [options]
 * @returns {Array<[number, number]>}
 */
export function offsetPolyline(points, distance, { closed = false, miterLimit = 4 } = {}) {
  if (!Array.isArray(points)) return [];
  let pts = dedupe(points);
  if (closed && pts.length > 2) {
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (Math.abs(first[0] - last[0]) < 1e-9 && Math.abs(first[1] - last[1]) < 1e-9) pts = pts.slice(0, -1);
  }
  const n = pts.length;
  if (n < 2 || !Number.isFinite(distance)) return pts.map((p) => [p[0], p[1]]);
  if (distance === 0) return pts.map((p) => [p[0], p[1]]);

  const segCount = closed ? n : n - 1;
  const normals = [];
  for (let i = 0; i < segCount; i += 1) normals.push(leftNormal(pts[i], pts[(i + 1) % n]));

  const out = [];
  const limit = Math.max(1, miterLimit);
  for (let i = 0; i < n; i += 1) {
    const p = pts[i];
    if (!closed && (i === 0 || i === n - 1)) {
      const nrm = normals[i === 0 ? 0 : segCount - 1];
      out.push([p[0] + nrm[0] * distance, p[1] + nrm[1] * distance]);
      continue;
    }
    const prev = normals[(i - 1 + segCount) % segCount];
    const next = normals[i % segCount];
    const bx = prev[0] + next[0];
    const by = prev[1] + next[1];
    const blen = Math.hypot(bx, by);
    const cosHalf = blen / 2; // cos of half the turn angle between the two normals
    if (blen < 1e-9 || 1 / cosHalf > limit) {
      out.push([p[0] + prev[0] * distance, p[1] + prev[1] * distance]);
      out.push([p[0] + next[0] * distance, p[1] + next[1] * distance]);
    } else {
      const scale = distance / (cosHalf * blen);
      out.push([p[0] + bx * scale, p[1] + by * scale]);
    }
  }
  return out;
}

/** Compact number for path data: 3 decimals, no trailing zeros, no "-0". */
export function formatNumber(value) {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/**
 * Path data for a polyline.
 * @param {Array<[number, number]>} points
 * @param {boolean} [closed]
 */
export function pointsToPathData(points, closed = false) {
  if (!points.length) return '';
  const body = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${formatNumber(p[0])} ${formatNumber(p[1])}`).join('');
  return closed ? `${body}Z` : body;
}
