/*
 * 2D affine matrices in canvas order [a, b, c, d, e, f]:
 *   x' = a·x + c·y + e,   y' = b·x + d·y + f
 * Angles in degrees, clockwise positive (y down).
 */

/** @typedef {[number, number, number, number, number, number]} Matrix */

/** @type {Readonly<Matrix>} */
export const IDENTITY = Object.freeze([1, 0, 0, 1, 0, 0]);

/**
 * translate(x, y) · rotate(rotation) · scale(scaleX, scaleY)
 * @param {{ x?: number, y?: number, rotation?: number, scaleX?: number, scaleY?: number }} [transform]
 * @returns {Matrix}
 */
export function toMatrix({ x = 0, y = 0, rotation = 0, scaleX = 1, scaleY = 1 } = {}) {
  const r = (rotation * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  return [cos * scaleX, sin * scaleX, -sin * scaleY, cos * scaleY, x, y];
}

/**
 * m1 · m2 — the result applies m2 first, then m1.
 * @param {Matrix} m1
 * @param {Matrix} m2
 * @returns {Matrix}
 */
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

/**
 * Inverse matrix, or null when the matrix is singular (zero scale).
 * @param {Matrix} m
 * @returns {Matrix | null}
 */
export function invert(m) {
  const [a, b, c, d, e, f] = m;
  const det = a * d - b * c;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-12) return null;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}

/**
 * @param {Matrix} m
 * @param {[number, number]} point
 * @returns {[number, number]}
 */
export function applyMatrix(m, [x, y]) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/** Matrix as a DOMMatrix2DInit dictionary (CanvasPattern.setTransform, ctx.setTransform). */
export function toMatrixInit(m) {
  return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] };
}
