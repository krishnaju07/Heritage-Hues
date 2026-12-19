/*
 * Primitive shapes for library artwork, all as exact L/C contours.
 * Angles: degrees, 0 = up (12 o'clock), clockwise — the convention of polar() in geometry.js.
 */
import { KAPPA, contour, curveTo, lineTo, polar, reverseContour, sampleContour, toRad } from './geometry.js';

/** Circle as four cubic quarter arcs. */
export function circle(cx, cy, r) {
  const k = r * KAPPA;
  return contour([cx + r, cy], [
    curveTo([cx + r, cy + k], [cx + k, cy + r], [cx, cy + r]),
    curveTo([cx - k, cy + r], [cx - r, cy + k], [cx - r, cy]),
    curveTo([cx - r, cy - k], [cx - k, cy - r], [cx, cy - r]),
    curveTo([cx + k, cy - r], [cx + r, cy - k], [cx + r, cy]),
  ]);
}

/** Ellipse, optionally rotated (degrees clockwise) about its centre. */
export function ellipse(cx, cy, rx, ry, degrees = 0) {
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  const local = [
    [rx, 0],
    [rx, ky],
    [kx, ry],
    [0, ry],
    [-kx, ry],
    [-rx, ky],
    [-rx, 0],
    [-rx, -ky],
    [-kx, -ry],
    [0, -ry],
    [kx, -ry],
    [rx, -ky],
  ];
  const cos = Math.cos(toRad(degrees));
  const sin = Math.sin(toRad(degrees));
  const p = local.map(([x, y]) => [cx + x * cos - y * sin, cy + x * sin + y * cos]);
  return contour(p[0], [
    curveTo(p[1], p[2], p[3]),
    curveTo(p[4], p[5], p[6]),
    curveTo(p[7], p[8], p[9]),
    curveTo(p[10], p[11], p[0]),
  ]);
}

/** Ring (annulus) as outer + reversed inner circle: fills correctly with nonzero and evenodd. */
export function ring(cx, cy, outer, inner) {
  return [circle(cx, cy, outer), reverseContour(circle(cx, cy, inner))];
}

/** Closed (or open) straight-edged contour through points. */
export function polygon(points, closed = true) {
  const [first, ...rest] = points;
  return contour(first, rest.map((p) => lineTo(p)), closed);
}

export function rect(x, y, width, height) {
  return polygon([
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
  ]);
}

/** Square ring (frame) between an outer and an inner rectangle. */
export function frame(x, y, width, height, thickness) {
  return [
    rect(x, y, width, height),
    reverseContour(rect(x + thickness, y + thickness, width - 2 * thickness, height - 2 * thickness)),
  ];
}

export function regularPolygonPoints(cx, cy, sides, r, startDegrees = 0) {
  return Array.from({ length: sides }, (_, i) => polar(cx, cy, r, startDegrees + (i * 360) / sides));
}

export const regularPolygon = (cx, cy, sides, r, startDegrees = 0) =>
  polygon(regularPolygonPoints(cx, cy, sides, r, startDegrees));

/** Star with `points` tips between radii outer/inner; first tip at startDegrees (0 = up). */
export function starPoints(cx, cy, points, outer, inner, startDegrees = 0) {
  const out = [];
  for (let i = 0; i < points * 2; i += 1) {
    out.push(polar(cx, cy, i % 2 === 0 ? outer : inner, startDegrees + (i * 180) / points));
  }
  return out;
}

export const star = (cx, cy, points, outer, inner, startDegrees = 0) =>
  polygon(starPoints(cx, cy, points, outer, inner, startDegrees));

/** Inner radius of an {n/2} star formed by overlapping regular polygons (eight-point star = two squares). */
export const compoundStarInner = (outer, points) =>
  (outer * Math.cos((2 * Math.PI) / points)) / Math.cos(Math.PI / points);

/** Diamond (rhombus) centred at (cx, cy) with half-width hw and half-height hh. */
export function diamond(cx, cy, hw, hh = hw) {
  return polygon([
    [cx, cy - hh],
    [cx + hw, cy],
    [cx, cy + hh],
    [cx - hw, cy],
  ]);
}

/** Cubic segments for a circular arc from a0 to a1 degrees (0 = up, clockwise; a1 < a0 runs backwards). */
export function arcSegments(cx, cy, r, a0, a1) {
  const sweep = a1 - a0;
  const pieces = Math.max(1, Math.ceil(Math.abs(sweep) / 90 - 1e-9));
  const step = sweep / pieces;
  const k = (4 / 3) * Math.tan(toRad(step) / 4) * r;
  const segs = [];
  for (let i = 0; i < pieces; i += 1) {
    const s = toRad(a0 + i * step - 90);
    const e = toRad(a0 + (i + 1) * step - 90);
    const p0 = [cx + r * Math.cos(s), cy + r * Math.sin(s)];
    const p1 = [cx + r * Math.cos(e), cy + r * Math.sin(e)];
    segs.push(
      curveTo(
        [p0[0] - k * Math.sin(s), p0[1] + k * Math.cos(s)],
        [p1[0] + k * Math.sin(e), p1[1] - k * Math.cos(e)],
        p1,
      ),
    );
  }
  return segs;
}

/** Open arc contour. */
export const arc = (cx, cy, r, a0, a1) => contour(polar(cx, cy, r, a0), arcSegments(cx, cy, r, a0, a1), false);

/** Closed annular sector (a band slice between two radii). */
export function sector(cx, cy, outer, inner, a0, a1) {
  return contour(polar(cx, cy, outer, a0), [
    ...arcSegments(cx, cy, outer, a0, a1),
    lineTo(polar(cx, cy, inner, a1)),
    ...arcSegments(cx, cy, inner, a1, a0),
  ]);
}

/**
 * Outline of the union of `lobes` circles of radius r whose centres sit on a ring of radius d:
 * trefoils, quatrefoils, scalloped roundels. Requires r > d·sin(π/lobes) so neighbours overlap.
 */
export function lobed(cx, cy, lobes, d, r, startDegrees = 0) {
  const half = Math.PI / lobes;
  const reach = r * r - d * d * Math.sin(half) ** 2;
  if (reach <= 0) throw new Error(`lobed(): lobes do not overlap (r=${r}, d=${d}, n=${lobes})`);
  const notchRadius = d * Math.cos(half) + Math.sqrt(reach);
  const step = 360 / lobes;
  const notch = (i) => polar(cx, cy, notchRadius, startDegrees + i * step + step / 2);
  const angleFrom = ([px, py], [x, y]) => (Math.atan2(y - py, x - px) * 180) / Math.PI + 90;
  const segs = [];
  for (let i = 0; i < lobes; i += 1) {
    const centre = polar(cx, cy, d, startDegrees + i * step);
    const a0 = angleFrom(centre, notch(i - 1));
    let a1 = angleFrom(centre, notch(i));
    while (a1 <= a0) a1 += 360;
    segs.push(...arcSegments(centre[0], centre[1], r, a0, a1));
  }
  return contour(notch(-1), segs);
}

/** Dots evenly spaced on a circle. */
export function dotsOnCircle(cx, cy, radius, count, dotRadius, startDegrees = 0) {
  return Array.from({ length: count }, (_, i) => {
    const [x, y] = polar(cx, cy, radius, startDegrees + (i * 360) / count);
    return circle(x, y, dotRadius);
  });
}

/** Dots on a circular arc from a0 to a1 degrees (both ends included). */
export function dotsOnArc(cx, cy, radius, a0, a1, count, dotRadius) {
  return Array.from({ length: count }, (_, i) => {
    const [x, y] = polar(cx, cy, radius, a0 + ((a1 - a0) * i) / Math.max(1, count - 1));
    return circle(x, y, dotRadius);
  });
}

/** Dots evenly spaced along any contour (Ajrakh resist-dot rows). */
export function dotsAlong(c, count, dotRadius, range) {
  return sampleContour(c, count, range).map(({ x, y }) => circle(x, y, dotRadius));
}

/** Dots along a straight line from a to b (endpoints included). */
export function dotsOnLine([x1, y1], [x2, y2], count, dotRadius) {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    return circle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, dotRadius);
  });
}

/** Rectangle of thickness `width` along the segment a → b (lattice bars). */
export function bar([x1, y1], [x2, y2], width) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / len) * (width / 2);
  const ny = ((x2 - x1) / len) * (width / 2);
  return polygon([
    [x1 + nx, y1 + ny],
    [x2 + nx, y2 + ny],
    [x2 - nx, y2 - ny],
    [x1 - nx, y1 - ny],
  ]);
}

/** Signed area (positive = clockwise on screen). */
export function signedArea(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  }
  return sum / 2;
}

/**
 * Mitred inset of a simple polygon by distance d (negative d = outset). Gives the even white
 * "resist line" between Ajrakh colour fields that a uniform scale cannot.
 */
export function insetPoints(points, d) {
  const n = points.length;
  const sign = signedArea(points) > 0 ? 1 : -1;
  const lines = points.map((p, i) => {
    const q = points[(i + 1) % n];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * sign * d;
    const ny = (dx / len) * sign * d;
    return { p: [p[0] + nx, p[1] + ny], v: [dx, dy] };
  });
  return lines.map((cur, i) => {
    const prev = lines[(i - 1 + n) % n];
    const det = prev.v[0] * cur.v[1] - prev.v[1] * cur.v[0];
    if (Math.abs(det) < 1e-9) return cur.p;
    const t = ((cur.p[0] - prev.p[0]) * cur.v[1] - (cur.p[1] - prev.p[1]) * cur.v[0]) / det;
    return [prev.p[0] + prev.v[0] * t, prev.p[1] + prev.v[1] * t];
  });
}

export const insetPolygon = (points, d) => polygon(insetPoints(points, d));
