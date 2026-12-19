/*
 * Colour conversions for the picker (hex ↔ RGB ↔ HSV). Kept local because the
 * engine's colour module works in RGB for rendering and has no HSV.
 */

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Normalise user input to '#rrggbb' (lowercase), or null when invalid.
 * Accepts 'abc', '#abc', 'a1b2c3', '#A1B2C3'.
 * @param {unknown} input
 * @returns {string | null}
 */
export function normalizeHex(input) {
  if (typeof input !== 'string') return null;
  const match = HEX.exec(input.trim());
  if (!match) return null;
  let digits = match[1].toLowerCase();
  if (digits.length === 3) digits = digits.split('').map((d) => d + d).join('');
  return `#${digits}`;
}

/** '#rrggbb' → { r, g, b } in 0…255. */
export function hexToRgb(hex) {
  const normalized = normalizeHex(hex) ?? '#000000';
  const value = Number.parseInt(normalized.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

/** { r, g, b } → '#rrggbb'. */
export function rgbToHex({ r, g, b }) {
  const part = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

/** { r, g, b } → { h: 0…360, s: 0…1, v: 0…1 }. */
export function rgbToHsv({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max };
}

/** { h, s, v } → { r, g, b }. */
export function hsvToRgb({ h, s, v }) {
  const hue = (((h % 360) + 360) % 360) / 60;
  const chroma = v * s;
  const x = chroma * (1 - Math.abs((hue % 2) - 1));
  const m = v - chroma;
  const [r, g, b] =
    hue < 1 ? [chroma, x, 0] : hue < 2 ? [x, chroma, 0] : hue < 3 ? [0, chroma, x] : hue < 4 ? [0, x, chroma] : hue < 5 ? [x, 0, chroma] : [chroma, 0, x];
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}

export const hexToHsv = (hex) => rgbToHsv(hexToRgb(hex));
export const hsvToHex = (hsv) => rgbToHex(hsvToRgb(hsv));

/** Relative luminance (WCAG) of a hex colour, 0…1. */
export function luminanceOf(hex) {
  const { r, g, b } = hexToRgb(hex);
  const channel = (c) => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** True when a swatch needs a dark check mark / border to stay visible. */
export function isLightColor(hex) {
  return luminanceOf(hex) > 0.45;
}

/** Plain-language name for a hex colour, for screen readers ('#a8823f'). */
export function describeColor(hex) {
  const normalized = normalizeHex(hex);
  return normalized ? normalized.toUpperCase() : 'No colour';
}
