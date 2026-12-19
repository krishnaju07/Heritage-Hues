export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const round = (value, step = 1) => Math.round(value / step) * step;
export const toRadians = (degrees) => (degrees * Math.PI) / 180;
export const toDegrees = (radians) => (radians * 180) / Math.PI;

/** Normalise an angle to (-180, 180]. */
export function normalizeAngle(degrees) {
  const a = ((((degrees + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
}

/** Finite number or fallback; clamps when bounds are given. */
export function toFiniteNumber(value, fallback, min = -Infinity, max = Infinity) {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? clamp(n, min, max) : fallback;
}
