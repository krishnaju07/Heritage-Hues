/*
 * Contour geometry for library artwork.
 *
 * A contour is a list of absolute segments (straight lines or cubic Béziers) starting at a point.
 * Keeping everything as L/C segments means every affine transform (rotate, mirror, scale) is exact,
 * so polar repetition and mirrored halves stay perfectly symmetric. Shapes are serialised to SVG
 * path data only at the very end (toPathData).
 */

/** @typedef {[number, number] | [number, number, boolean]} Point   optional third item = sharp corner (curves.js) */
/** @typedef {{ type: 'L', p: Point } | { type: 'C', c1: Point, c2: Point, p: Point }} Segment */
/** @typedef {{ start: Point, segs: Segment[], closed: boolean }} Contour */
/** @typedef {[number, number, number, number, number, number]} Matrix   [a, b, c, d, e, f] like canvas setTransform */

/** Cubic handle length for a quarter circle. */
export const KAPPA = 0.5522847498307936;

const DEG = Math.PI / 180;

/**
 * Round to 2 decimals for compact path data; never emits "-0" or exponent notation.
 * Formats from integers (much faster than float-to-string for the ~200k numbers of the library).
 */
export function fmt(value) {
  if (!Number.isFinite(value)) throw new Error(`Non-finite coordinate in motif path: ${value}`);
  const r = Math.round(value * 100);
  if (r === 0) return '0';
  const a = r < 0 ? -r : r;
  const whole = Math.floor(a / 100);
  const frac = a - whole * 100;
  const text = frac === 0 ? `${whole}` : frac % 10 === 0 ? `${whole}.${frac / 10}` : `${whole}.${frac < 10 ? '0' : ''}${frac}`;
  return r < 0 ? `-${text}` : text;
}

export const lineTo = (p) => ({ type: 'L', p });
export const curveTo = (c1, c2, p) => ({ type: 'C', c1, c2, p });

/** @returns {Contour} */
export function contour(start, segs, closed = true) {
  return { start, segs, closed };
}

/** Collect contours from any nesting of arrays. */
export function flatContours(input) {
  if (!input) return [];
  if (Array.isArray(input)) return input.flatMap(flatContours);
  return [input];
}

/** Apply fn(point) → point to every point. A single contour in gives a single contour out. */
export function mapPoints(input, fn) {
  const out = flatContours(input).map((c) => ({
    start: fn(c.start),
    closed: c.closed,
    segs: c.segs.map((s) => (s.type === 'L' ? lineTo(fn(s.p)) : curveTo(fn(s.c1), fn(s.c2), fn(s.p)))),
  }));
  return Array.isArray(input) ? out : out[0];
}

/* ---------- affine matrices ---------- */

export const identity = () => [1, 0, 0, 1, 0, 0];

/** m1 ∘ m2: apply m2 first, then m1. */
export function multiply(m1, m2) {
  const [a1, b1, c1, d1, e1, f1] = m1;
  const [a2, b2, c2, d2, e2, f2] = m2;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}

/** Compose matrices in application order: compose(first, second, …). */
export function compose(...matrices) {
  return matrices.reduce((acc, m) => multiply(m, acc), identity());
}

export function applyMatrix(m, [x, y]) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/** Rotation in degrees, clockwise on screen (y down), about (cx, cy). */
export function rotation(degrees, cx = 0, cy = 0) {
  const cos = Math.cos(degrees * DEG);
  const sin = Math.sin(degrees * DEG);
  return [cos, sin, -sin, cos, cx - cx * cos + cy * sin, cy - cx * sin - cy * cos];
}

export function scaling(sx, sy = sx, cx = 0, cy = 0) {
  return [sx, 0, 0, sy, cx - sx * cx, cy - sy * cy];
}

export const translation = (dx, dy) => [1, 0, 0, 1, dx, dy];
export const mirrorX = (axisX) => scaling(-1, 1, axisX, 0);
export const mirrorY = (axisY) => scaling(1, -1, 0, axisY);

/** Transform contours by a matrix (keeps the sharp flag of points). */
export function transform(input, m) {
  return mapPoints(input, (p) => {
    const q = applyMatrix(m, p);
    return p.length > 2 ? [q[0], q[1], p[2]] : q;
  });
}

export const rotate = (input, degrees, cx = 0, cy = 0) => transform(input, rotation(degrees, cx, cy));
export const scale = (input, sx, sy = sx, cx = 0, cy = 0) => transform(input, scaling(sx, sy, cx, cy));
export const translate = (input, dx, dy) => transform(input, translation(dx, dy));

/** Reverse traversal direction (used for holes with the nonzero rule). */
export function reverseContour(c) {
  const points = [c.start, ...c.segs.map((s) => s.p)];
  const segs = [...c.segs];
  const last = points[points.length - 1];
  if (c.closed && (last[0] !== c.start[0] || last[1] !== c.start[1])) {
    segs.push(lineTo(c.start));
    points.push(c.start);
  }
  const reversed = [];
  for (let i = segs.length - 1; i >= 0; i -= 1) {
    const s = segs[i];
    const target = points[i];
    reversed.push(s.type === 'L' ? lineTo(target) : curveTo(s.c2, s.c1, target));
  }
  return contour(points[points.length - 1], reversed, c.closed);
}

/** Serialise contours to SVG path data (M, L, C, Z only). */
export function toPathData(input) {
  const pt = (p) => `${fmt(p[0])} ${fmt(p[1])}`;
  return flatContours(input)
    .map((c) => {
      const body = c.segs
        .map((s) => (s.type === 'L' ? `L${pt(s.p)}` : `C${pt(s.c1)} ${pt(s.c2)} ${pt(s.p)}`))
        .join('');
      return `M${pt(c.start)}${body}${c.closed ? 'Z' : ''}`;
    })
    .join('');
}

/* ---------- sampling ---------- */

function cubicPoint(p0, c1, c2, p, t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const cc = 3 * u * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * c1[0] + cc * c2[0] + d * p[0], a * p0[1] + b * c1[1] + cc * c2[1] + d * p[1]];
}

/** Dense polyline approximation of one contour (closing segment included when closed). */
export function flatten(c, steps = 24) {
  const points = [[c.start[0], c.start[1]]];
  let prev = c.start;
  for (const s of c.segs) {
    if (s.type === 'L') points.push([s.p[0], s.p[1]]);
    else for (let i = 1; i <= steps; i += 1) points.push(cubicPoint(prev, s.c1, s.c2, s.p, i / steps));
    prev = s.p;
  }
  if (c.closed) points.push([c.start[0], c.start[1]]);
  return points;
}

/**
 * Evenly spaced points (by arc length) along a contour, with tangent angles in degrees.
 * Closed contours: `count` points, no duplicate at the seam. Open: endpoints included.
 * @returns {Array<{ x: number, y: number, angle: number }>}
 */
export function sampleContour(c, count, { from = 0, to = 1 } = {}) {
  const poly = flatten(c, 16);
  const lengths = [0];
  for (let i = 1; i < poly.length; i += 1) {
    const dx = poly[i][0] - poly[i - 1][0];
    const dy = poly[i][1] - poly[i - 1][1];
    lengths.push(lengths[i - 1] + Math.sqrt(dx * dx + dy * dy));
  }
  const total = lengths[lengths.length - 1];
  const out = [];
  const span = to - from;
  let i = 1;
  for (let k = 0; k < count; k += 1) {
    const f = c.closed && span === 1 ? k / count : count === 1 ? 0.5 : k / (count - 1);
    const target = (from + span * f) * total;
    // Targets only increase, so the segment search resumes where the last one stopped.
    while (i < lengths.length - 1 && lengths[i] < target) i += 1;
    const seg = lengths[i] - lengths[i - 1] || 1;
    const t = (target - lengths[i - 1]) / seg;
    const a = poly[i - 1];
    const b = poly[i];
    out.push({
      x: a[0] + (b[0] - a[0]) * t,
      y: a[1] + (b[1] - a[1]) * t,
      angle: Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG,
    });
  }
  return out;
}

/** Axis-aligned bounds of contours (from flattened points). */
export function boundsOf(input) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of flatContours(input)) {
    for (const [x, y] of flatten(c, 8)) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export const toRad = (degrees) => degrees * DEG;

/** Point at `radius` and `degrees` (0 = up, clockwise) around (cx, cy). */
export function polar(cx, cy, radius, degrees) {
  const a = (degrees - 90) * DEG;
  return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
}
