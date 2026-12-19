/*
 * Organic curve builders: Catmull-Rom smoothing, mirrored halves, petals, leaves, tapered pen
 * strokes (the kalam line of Kalamkari), spirals and the paisley (buta) body.
 * Angles: degrees, 0 = up, clockwise.
 */
import {
  applyMatrix,
  compose,
  contour,
  curveTo,
  mapPoints,
  rotation,
  sampleContour,
  scaling,
  toRad,
  transform,
  translation,
} from './geometry.js';

const isSharp = (p) => p.length > 2 && p[2] === true;

/**
 * Smooth contour through points (centripetal-free uniform Catmull-Rom → cubic Bézier).
 * Points flagged sharp ([x, y, true]) become corners: zero-length handles on that side.
 * @param {Array<[number, number] | [number, number, boolean]>} points
 */
export function smooth(points, { closed = true, tension = 1 } = {}) {
  const n = points.length;
  if (n < 2) throw new Error('smooth() needs at least two points');
  const at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const segs = [];
  const count = closed ? n : n - 1;
  const k = tension / 6;
  for (let i = 0; i < count; i += 1) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1 = isSharp(p1) ? [p1[0], p1[1]] : [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
    const c2 = isSharp(p2) ? [p2[0], p2[1]] : [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
    segs.push(curveTo(c1, c2, [p2[0], p2[1]]));
  }
  return contour([points[0][0], points[0][1]], segs, closed);
}

/**
 * Symmetric closed shape from its right half. `half` runs from the top point on the axis down the
 * right side to the bottom point on the axis; the left side is the exact mirror image.
 */
export function mirrored(half, axisX = 0, options = {}) {
  const mirror = (p) => (p.length > 2 ? [2 * axisX - p[0], p[1], p[2]] : [2 * axisX - p[0], p[1]]);
  const left = half.slice(1, -1).reverse().map(mirror);
  return smooth([...half, ...left], { ...options, closed: true });
}

/** Place a locally built shape (origin = attachment point, pointing up) at (x, y), rotated. */
export function place(input, x, y, degrees = 0, s = 1) {
  return transform(input, compose(scaling(s, s), rotation(degrees), translation(x, y)));
}

/**
 * Petal pointing up from its base at the origin, then placed at (x, y) rotated by `angle`.
 * belly = 0…1 position of the widest point; tip: 'sharp' | 'round' | 'notch'.
 */
export function petal({ x = 0, y = 0, length, width, angle = 0, belly = 0.45, tip = 'sharp', base = 0.18 }) {
  const L = length;
  const w = width / 2;
  const half = [];
  if (tip === 'round') {
    half.push([0, -L], [w * 0.62, -L * 0.93]);
  } else if (tip === 'notch') {
    half.push([0, -L * 0.9, true], [w * 0.45, -L, true], [w * 0.8, -L * 0.88]);
  } else {
    half.push([0, -L, true], [w * 0.5, -L * (belly + (1 - belly) * 0.6)]);
  }
  half.push([w, -L * belly], [w * 0.72, -L * belly * 0.42], [w * base, -L * 0.04], [0, 0, true]);
  return place(mirrored(half), x, y, angle);
}

/**
 * Ring of identical petals around (x, y), bases at radius `base`, first petal pointing at `offset`.
 * @returns {Array} contours
 */
export function petalRing({ x, y, count, length, width, offset = 0, base = 0, tip = 'sharp', belly = 0.45 }) {
  return Array.from({ length: count }, (_, i) => {
    const a = offset + (i * 360) / count;
    const r = (a - 90) * (Math.PI / 180);
    return petal({ x: x + base * Math.cos(r), y: y + base * Math.sin(r), length, width, angle: a, tip, belly });
  });
}

/**
 * Leaf from base (origin) to tip, pointing up, optionally bent sideways (bend = fraction of length
 * the tip shifts right), then placed. Returns { outline, midrib, veins(count) }.
 */
export function leaf({ x = 0, y = 0, length, width, angle = 0, bend = 0, belly = 0.42 }) {
  const L = length;
  const w = width / 2;
  const half = [
    [0, -L, true],
    [w * 0.45, -L * 0.82],
    [w * 0.92, -L * (belly + 0.12)],
    [w, -L * belly],
    [w * 0.66, -L * 0.14],
    [0, 0, true],
  ];
  const bendFn = (p) => {
    const t = Math.max(0, -p[1] / L);
    const q = [p[0] + bend * L * t * t, p[1]];
    return p.length > 2 ? [q[0], q[1], p[2]] : q;
  };
  const m = compose(rotation(angle), translation(x, y));
  const finish = (c) => transform(mapPoints(c, bendFn), m);
  const outline = finish(mirrored(half));
  const midrib = finish(
    smooth(
      [
        [0, 0],
        [0, -L * 0.35],
        [0, -L * 0.7],
        [0, -L * 0.96],
      ],
      { closed: false },
    ),
  );
  const veins = (count, reach = 0.78) =>
    Array.from({ length: count }, (_, i) => {
      const t = 0.18 + (0.7 * i) / Math.max(1, count - 1);
      const yv = -L * t;
      const wv = w * reach * Math.sin(Math.PI * Math.min(0.98, t + 0.08));
      return [-1, 1].map((side) =>
        finish(
          smooth(
            [
              [0, yv],
              [side * wv * 0.55, yv - L * 0.05],
              [side * wv, yv - L * 0.1],
            ],
            { closed: false },
          ),
        ),
      );
    }).flat(2);
  return { outline, midrib, veins };
}

/**
 * Tapered pen stroke along a smooth centreline: the hand-drawn kalam line.
 * taper: 'both' | 'end' | 'start' | 'none'; width = maximum width.
 */
export function stroke(points, { width, taper = 'end', minWidth = 0.18, samples } = {}) {
  const centre = smooth(points, { closed: false });
  const length = points.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0);
  const count = samples ?? Math.max(10, Math.min(48, Math.round(length / 6)));
  const pts = sampleContour(centre, count);
  const profile = (t) => {
    if (taper === 'none') return 1;
    if (taper === 'end') return minWidth + (1 - minWidth) * Math.pow(1 - t, 0.75);
    if (taper === 'start') return minWidth + (1 - minWidth) * Math.pow(t, 0.75);
    return minWidth + (1 - minWidth) * Math.pow(Math.sin(Math.PI * t), 0.6);
  };
  const left = [];
  const right = [];
  pts.forEach((p, i) => {
    const t = i / (pts.length - 1);
    const a = toRad(p.angle);
    const h = (width * profile(t)) / 2;
    const nx = -Math.sin(a) * h;
    const ny = Math.cos(a) * h;
    left.push([p.x + nx, p.y + ny]);
    right.push([p.x - nx, p.y - ny]);
  });
  const corner = (p) => [p[0], p[1], true];
  const n = pts.length;
  return smooth([
    corner(left[0]),
    ...left.slice(1, -1),
    corner(left[n - 1]),
    corner(right[n - 1]),
    ...right.slice(1, -1).reverse(),
    corner(right[0]),
  ]);
}

/** Points along an Archimedean spiral (degrees: 0 = up, clockwise; dir -1 = anticlockwise). */
export function spiralPoints(cx, cy, { from, to, turns, start = 0, dir = 1, steps = 28 }) {
  return Array.from({ length: steps }, (_, i) => {
    const t = i / (steps - 1);
    const r = from + (to - from) * t;
    const a = toRad(start + dir * t * turns * 360 - 90);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

/**
 * Normalised paisley (buta) outline, about 0.86 tall centred on the origin: a long convex back,
 * a waisted neck and a pointed tip curling over to the upper right. plump widens the body, hook
 * pushes the overhanging tip further out.
 */
export function paisleyPoints({ plump = 1, hook = 1 } = {}) {
  const h = (hook - 1) * 0.05;
  const base = [
    [0.3 + h, -0.258, true],
    [0.276 + h * 0.8, -0.354],
    [0.204, -0.414],
    [0.096, -0.426],
    [-0.024, -0.378],
    [-0.144, -0.27],
    [-0.228, -0.09],
    [-0.258, 0.102],
    [-0.228, 0.294],
    [-0.12, 0.414],
    [0.036, 0.432],
    [0.168, 0.354],
    [0.228, 0.21],
    [0.216, 0.054],
    [0.168, -0.066],
    [0.138, -0.162],
    [0.156, -0.246],
    [0.216 + h * 0.6, -0.294],
  ];
  return base.map(([x, y, sharp]) => (sharp ? [x * plump, y, true] : [x * plump, y]));
}

/**
 * True inward offset of a closed smooth contour by distance d (motif units): samples the outline,
 * moves each sample along its inward normal, drops samples that land nearer than d to another part
 * of the outline (the swallowtail at sharp tips and tight necks) and re-smooths the rest.
 * Returns null when the offset collapses.
 */
export function offsetContour(c, d, samples = 72) {
  const dense = sampleContour(c, samples * 2);
  let area = 0;
  dense.forEach((p, i) => {
    const q = dense[(i + 1) % dense.length];
    area += p.x * q.y - q.x * p.y;
  });
  const sign = area > 0 ? 1 : -1;
  const minSquared = (Math.abs(d) * 0.94) ** 2;
  const kept = [];
  for (const p of sampleContour(c, samples)) {
    const a = toRad(p.angle);
    const qx = p.x - Math.sin(a) * d * sign;
    const qy = p.y + Math.cos(a) * d * sign;
    let clear = true;
    for (let k = 0; k < dense.length && clear; k += 1) {
      const dx = dense[k].x - qx;
      const dy = dense[k].y - qy;
      clear = dx * dx + dy * dy >= minSquared;
    }
    if (clear) kept.push([qx, qy]);
  }
  return kept.length >= 8 ? smooth(kept) : null;
}

/** The body's heart (centre of the round end), in normalised coordinates. */
const HEART = [-0.018, 0.18];

function paisleyMatrix({ x = 0, y = 0, height, angle = 0, flip = false }) {
  return compose(scaling(flip ? -height : height, height), rotation(angle), translation(x, y));
}

/**
 * Paisley contour placed at (x, y) with size `height`. `inset` (0…1, a fraction of the body's
 * half-width) gives a true parallel band inside the outline, so nested bands stay even through the
 * neck and the curl; negative insets grow it. Very deep insets fall back to shrinking towards the heart.
 */
export function paisley({ plump = 1, hook = 1, inset = 0, ...placement }) {
  const outline = transform(smooth(paisleyPoints({ plump, hook })), paisleyMatrix(placement));
  if (inset === 0) return outline;
  const distance = inset * placement.height * 0.25 * plump;
  const offset = offsetContour(outline, distance);
  if (offset) return offset;
  const heart = [HEART[0] * plump, HEART[1]];
  const k = Math.max(0.05, 1 - inset);
  const local = paisleyPoints({ plump, hook }).map((p) => [heart[0] + (p[0] - heart[0]) * k, heart[1] + (p[1] - heart[1]) * k]);
  return transform(smooth(local), paisleyMatrix(placement));
}

/** Map a point given in normalised body coordinates (see paisleyPoints) into motif space. */
export function paisleyPoint(body, [nx, ny]) {
  return applyMatrix(paisleyMatrix(body), [nx * (body.plump ?? 1), ny]);
}

/** Where a paisley's heart (body centre) lands, for placing inner ornaments. */
export function paisleyHeart(body) {
  return paisleyPoint(body, HEART);
}
