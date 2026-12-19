/*
 * Colour arithmetic and WCAG 2 contrast. Mixing is linear in sRGB, which is
 * what designers expect from a "tint" or "shade" slider.
 */
import { parseColor, rgbaToHex } from './parse.js';

/** Interface ink colours (DESIGN_SYSTEM.md): charcoal on light grounds, ivory on dark. */
export const INK_DARK = '#211c1a';
export const INK_LIGHT = '#fbf8f2';

const clamp01 = (t) => (Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0);

/**
 * Mix two colours: t = 0 → a, t = 1 → b.
 * @param {string} a
 * @param {string} b
 * @param {number} t
 * @returns {string | null} hex (eight digits when translucent); null if either colour is invalid
 */
export function mix(a, b, t) {
  const ca = parseColor(a);
  const cb = parseColor(b);
  if (!ca || !cb) return null;
  const k = clamp01(t);
  return rgbaToHex({
    r: ca.r + (cb.r - ca.r) * k,
    g: ca.g + (cb.g - ca.g) * k,
    b: ca.b + (cb.b - ca.b) * k,
    a: Math.round((ca.a + (cb.a - ca.a) * k) * 1000) / 1000,
  });
}

function shade(color, target, amount) {
  const c = parseColor(color);
  if (!c) return null;
  const k = clamp01(amount);
  return rgbaToHex({ r: c.r + (target - c.r) * k, g: c.g + (target - c.g) * k, b: c.b + (target - c.b) * k, a: c.a });
}

/** Move towards white by `amount` 0…1 (alpha kept). @returns {string | null} */
export function lighten(color, amount) {
  return shade(color, 255, amount);
}

/** Move towards black by `amount` 0…1 (alpha kept). @returns {string | null} */
export function darken(color, amount) {
  return shade(color, 0, amount);
}

const linear = (channel) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/**
 * WCAG relative luminance 0…1 (alpha ignored).
 * @param {string} color
 * @returns {number} NaN for an invalid colour
 */
export function luminance(color) {
  const c = parseColor(color);
  if (!c) return Number.NaN;
  return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b);
}

/**
 * WCAG contrast ratio 1…21.
 * @param {string} a
 * @param {string} b
 * @returns {number} NaN if either colour is invalid
 */
export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  if (Number.isNaN(la) || Number.isNaN(lb)) return Number.NaN;
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** True when light ink reads better than dark ink on this colour. Invalid colours → false. */
export function isDark(color) {
  const l = luminance(color);
  if (Number.isNaN(l)) return false;
  return contrastRatio(color, INK_LIGHT) > contrastRatio(color, INK_DARK);
}

/**
 * The interface ink with the higher contrast on `bg`: '#211c1a' or '#fbf8f2'.
 * @param {string} bg
 */
export function readableInk(bg) {
  return isDark(bg) ? INK_LIGHT : INK_DARK;
}
