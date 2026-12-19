/*
 * Colour parsing and conversion. Accepts the CSS forms people and SVG tools
 * write: #rgb #rgba #rrggbb #rrggbbaa, rgb()/rgba(), hsl()/hsla() (comma or
 * space syntax, "/ alpha"), named colours and `transparent`.
 */
import { NAMED_COLORS } from './named.js';

/** @typedef {{ r: number, g: number, b: number, a: number }} Rgba  r/g/b 0…255 (integers), a 0…1 */

const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNC = /^(rgba?|hsla?)\(\s*([^)]*)\)$/i;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const byte = (v) => Math.round(clamp(v, 0, 255));

function parseHex(hex) {
  const full = hex.length <= 4 ? [...hex].map((c) => c + c).join('') : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a: Math.round(a * 1000) / 1000 };
}

/** Split "a, b, c" / "a b c / d" into channel strings and an optional alpha string. */
function splitArgs(body) {
  const [channels, slashAlpha] = body.split('/');
  const parts = channels.trim().split(/\s*,\s*|\s+/).filter(Boolean);
  if (slashAlpha !== undefined) parts.push(slashAlpha.trim());
  return parts;
}

function parseNumber(token, percentScale) {
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%)?$/i.exec(token);
  if (!match) return null;
  const n = Number(match[1]);
  return match[2] ? (n / 100) * percentScale : n;
}

function parseAlpha(token) {
  if (token === undefined) return 1;
  const n = parseNumber(token, 1);
  return n === null ? null : clamp(n, 0, 1);
}

function parseHue(token) {
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|rad|grad|turn)?$/i.exec(token);
  if (!match) return null;
  const n = Number(match[1]);
  const unit = (match[2] ?? 'deg').toLowerCase();
  const deg = unit === 'rad' ? (n * 180) / Math.PI : unit === 'grad' ? n * 0.9 : unit === 'turn' ? n * 360 : n;
  return ((deg % 360) + 360) % 360;
}

/**
 * HSL → RGB. h in degrees, s and l 0…1.
 * @returns {{ r: number, g: number, b: number }}
 */
export function hslToRgb(h, s, l) {
  const hue = (((h % 360) + 360) % 360) / 360;
  const sat = clamp(s, 0, 1);
  const lig = clamp(l, 0, 1);
  if (sat === 0) {
    const v = byte(lig * 255);
    return { r: v, g: v, b: v };
  }
  const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
  const p = 2 * lig - q;
  const channel = (t) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return { r: byte(channel(hue + 1 / 3) * 255), g: byte(channel(hue) * 255), b: byte(channel(hue - 1 / 3) * 255) };
}

/**
 * RGB (0…255) → HSL (h degrees, s and l 0…1).
 * @returns {{ h: number, s: number, l: number }}
 */
export function rgbToHsl(r, g, b) {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

function parseFunction(name, body) {
  const parts = splitArgs(body);
  if (parts.length < 3 || parts.length > 4) return null;
  const a = parseAlpha(parts[3]);
  if (a === null) return null;
  if (name.startsWith('rgb')) {
    const channels = parts.slice(0, 3).map((t) => parseNumber(t, 255));
    if (channels.some((c) => c === null)) return null;
    return { r: byte(channels[0]), g: byte(channels[1]), b: byte(channels[2]), a };
  }
  const h = parseHue(parts[0]);
  const s = parseNumber(parts[1], 1);
  const l = parseNumber(parts[2], 1);
  if (h === null || s === null || l === null) return null;
  // hsl() saturation and lightness are percentages; bare numbers are read as percentages too (CSS 4).
  const sat = parts[1].endsWith('%') ? s : s / 100;
  const lig = parts[2].endsWith('%') ? l : l / 100;
  return { ...hslToRgb(h, sat, lig), a };
}

/**
 * Parse a CSS colour string.
 * @param {unknown} color
 * @returns {Rgba | null} null when the value is not a colour (including 'none', 'currentColor', url(…))
 */
export function parseColor(color) {
  if (typeof color !== 'string') return null;
  const text = color.trim().toLowerCase();
  if (text.length === 0 || text.length > 64) return null;
  if (text === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const hex = HEX.exec(text);
  if (hex) return parseHex(hex[1]);
  const named = NAMED_COLORS[text];
  if (named) return parseHex(named);
  const fn = FUNC.exec(text);
  return fn ? parseFunction(fn[1], fn[2]) : null;
}

const hex2 = (v) => byte(v).toString(16).padStart(2, '0');

/**
 * Lower-case hex. Six digits by default; eight when `alpha` is true and the colour is translucent.
 * @param {string} color
 * @param {{ alpha?: boolean }} [options]
 * @returns {string | null} null for unparseable input
 */
export function toHex(color, { alpha = false } = {}) {
  const c = parseColor(color);
  if (!c) return null;
  const base = `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
  return alpha && c.a < 1 ? `${base}${hex2(c.a * 255)}` : base;
}

/**
 * CSS rgba() string for canvas fills.
 * @param {string} color
 * @param {number} [alpha] replaces the colour's own alpha when given (clamped 0…1)
 * @returns {string | null} null for unparseable input
 */
export function toRgba(color, alpha) {
  const c = parseColor(color);
  if (!c) return null;
  const a = Number.isFinite(alpha) ? clamp(alpha, 0, 1) : c.a;
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${Math.round(a * 1000) / 1000})`;
}

/** Format channels (0…255, alpha 0…1) as hex; eight digits only when translucent. */
export function rgbaToHex({ r, g, b, a = 1 }) {
  const base = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  return a < 1 ? `${base}${hex2(a * 255)}` : base;
}
