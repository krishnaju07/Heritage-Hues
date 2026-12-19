/*
 * Colour discovery and replacement in (already sanitised) SVG markup: fill,
 * stroke, stop-color, flood-color, lighting-color and color, both as
 * attributes and as CSS declarations (style attributes and <style> blocks).
 */
import { COLOR_SLOTS } from '@/constants';
import { parseColor, toHex } from '../color/index.js';

const PROPS = 'fill|stroke|stop-color|flood-color|lighting-color|color';
const ATTRIBUTE = new RegExp(`(?<=\\s)(${PROPS})(\\s*=\\s*)(["'])(.*?)\\3`, 'gi');
const DECLARATION = new RegExp(`(?<=[\\s;{"'])(${PROPS})(\\s*:\\s*)([^;}"'<>!]+?)(?=\\s*(?:!important)?\\s*[;}"'])`, 'gi');

/** Hex for a paint value that is a real colour; null for none / currentColor / url(…) / transparent. */
function paintHex(value) {
  const c = parseColor(value);
  if (!c || c.a === 0) return null;
  return toHex(value);
}

function normalizeMap(colorMap) {
  const map = new Map();
  if (!colorMap || typeof colorMap !== 'object') return map;
  for (const [from, to] of Object.entries(colorMap)) {
    const key = toHex(from);
    const value = toHex(to);
    if (key && value) map.set(key, value);
  }
  return map;
}

/**
 * Replace colours in SVG markup.
 * @param {string} svgMarkup sanitised SVG (services/uploads)
 * @param {Record<string, string>} colorMap original colour → replacement (any CSS colour syntax)
 * @returns {string}
 */
export function recolorSvg(svgMarkup, colorMap) {
  if (typeof svgMarkup !== 'string') return '';
  const map = normalizeMap(colorMap);
  if (map.size === 0) return svgMarkup;
  const swap = (value) => {
    const hex = paintHex(value.trim());
    return hex && map.has(hex) ? map.get(hex) : value;
  };
  return svgMarkup
    .replace(ATTRIBUTE, (_, prop, eq, quote, value) => `${prop}${eq}${quote}${swap(value)}${quote}`)
    .replace(DECLARATION, (_, prop, colon, value) => `${prop}${colon}${swap(value)}`);
}

/**
 * Distinct colours used by the markup, lower-case hex, in order of first appearance.
 * @param {string} svgMarkup
 * @returns {string[]}
 */
export function extractSvgColors(svgMarkup) {
  if (typeof svgMarkup !== 'string') return [];
  const found = [];
  const seen = new Set();
  const collect = (value) => {
    const hex = paintHex(value.trim());
    if (hex && !seen.has(hex)) {
      seen.add(hex);
      found.push(hex);
    }
  };
  // Attributes and declarations are scanned in document order so the result order is stable.
  const hits = [];
  for (const m of svgMarkup.matchAll(ATTRIBUTE)) hits.push([m.index, m[4]]);
  for (const m of svgMarkup.matchAll(DECLARATION)) hits.push([m.index, m[3]]);
  hits.sort((a, b) => a[0] - b[0]).forEach(([, value]) => collect(value));
  return found;
}

/**
 * Recolour map for a vector upload: the asset's first four colours map to the slots in
 * COLOR_SLOTS order (primary, secondary, accent, ink). Hex keys in `colors` are also honoured,
 * so a full colour map can be passed when an upload has more than four colours.
 *
 * @param {{ colors?: string[] }} asset
 * @param {Partial<Record<string, string>>} [colors]
 * @returns {Record<string, string>}
 */
export function vectorColorMap(asset, colors) {
  const map = {};
  if (!colors || typeof colors !== 'object') return map;
  const assetColors = Array.isArray(asset?.colors) ? asset.colors : [];
  COLOR_SLOTS.forEach((slot, index) => {
    const from = toHex(assetColors[index]);
    const to = toHex(colors[slot]);
    if (from && to) map[from] = to;
  });
  for (const [key, value] of Object.entries(colors)) {
    if (key.startsWith('#') && toHex(key) && toHex(value)) map[toHex(key)] = toHex(value);
  }
  return map;
}
