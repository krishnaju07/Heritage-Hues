/*
 * Elliptical arc → cubic Béziers (SVG implementation notes, appendix B.2.4 / F.6).
 * Each output segment spans at most 90°, which keeps the radial error below
 * 0.03 % of the radius.
 */

const TAU = Math.PI * 2;

function vectorAngle(ux, uy, vx, vy) {
  const sign = ux * vy - uy * vx < 0 ? -1 : 1;
  const dot = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
  return sign * Math.acos(Math.max(-1, Math.min(1, dot)));
}

/**
 * Convert an SVG arc segment to cubic Bézier segments.
 *
 * @param {number} x1 start x
 * @param {number} y1 start y
 * @param {number} rx radius x (absolute value is used)
 * @param {number} ry radius y
 * @param {number} rotationDeg x-axis rotation in degrees
 * @param {number} largeArc 0 | 1
 * @param {number} sweep 0 | 1 (1 = positive angle direction)
 * @param {number} x2 end x
 * @param {number} y2 end y
 * @returns {Array<[number, number, number, number, number, number]> | null}
 *   cubic segments [c1x, c1y, c2x, c2y, x, y]; an empty array when the end points coincide
 *   (the arc is omitted); null when a radius is zero (the arc is a straight line).
 */
export function arcToCubics(x1, y1, rx, ry, rotationDeg, largeArc, sweep, x2, y2) {
  if (x1 === x2 && y1 === y2) return [];
  let rxa = Math.abs(rx);
  let rya = Math.abs(ry);
  if (rxa === 0 || rya === 0) return null;

  const phi = ((rotationDeg % 360) * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cos * dx2 + sin * dy2;
  const y1p = -sin * dx2 + cos * dy2;

  // Radii too small to reach the end point are scaled up uniformly.
  const lambda = (x1p * x1p) / (rxa * rxa) + (y1p * y1p) / (rya * rya);
  if (lambda > 1) {
    const root = Math.sqrt(lambda);
    rxa *= root;
    rya *= root;
  }

  const rx2 = rxa * rxa;
  const ry2 = rya * rya;
  const numerator = rx2 * ry2 - rx2 * y1p * y1p - ry2 * x1p * x1p;
  const denominator = rx2 * y1p * y1p + ry2 * x1p * x1p;
  const sign = Boolean(largeArc) === Boolean(sweep) ? -1 : 1;
  const coef = sign * Math.sqrt(Math.max(0, numerator / denominator));
  const cxp = (coef * rxa * y1p) / rya;
  const cyp = (-coef * rya * x1p) / rxa;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;

  const ux = (x1p - cxp) / rxa;
  const uy = (y1p - cyp) / rya;
  const vx = (-x1p - cxp) / rxa;
  const vy = (-y1p - cyp) / rya;
  const theta1 = vectorAngle(1, 0, ux, uy);
  let delta = vectorAngle(ux, uy, vx, vy);
  if (!sweep && delta > 0) delta -= TAU;
  if (sweep && delta < 0) delta += TAU;

  const count = Math.max(1, Math.ceil(Math.abs(delta) / (Math.PI / 2) - 1e-9));
  const step = delta / count;
  const k = (4 / 3) * Math.tan(step / 4);
  const map = (ex, ey) => [cx + rxa * cos * ex - rya * sin * ey, cy + rxa * sin * ex + rya * cos * ey];

  const segments = [];
  for (let i = 0; i < count; i += 1) {
    const t1 = theta1 + i * step;
    const t2 = t1 + step;
    const c1 = map(Math.cos(t1) - k * Math.sin(t1), Math.sin(t1) + k * Math.cos(t1));
    const c2 = map(Math.cos(t2) + k * Math.sin(t2), Math.sin(t2) - k * Math.cos(t2));
    const end = i === count - 1 ? [x2, y2] : map(Math.cos(t2), Math.sin(t2));
    segments.push([c1[0], c1[1], c2[0], c2[1], end[0], end[1]]);
  }
  return segments;
}
