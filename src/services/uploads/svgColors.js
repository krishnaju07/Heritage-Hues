/*
 * Colour handling for sanitised SVG uploads: paint values are rewritten to
 * canonical lowercase '#rrggbb' (so recolouring keys always match the markup)
 * and the distinct colours are collected, most used first.
 */
import { normalizeColorList, normalizeHexColor } from '@/model';

/** Attributes and CSS properties that carry paint colours. */
export const PAINT_PROPERTIES = [
  'fill',
  'stroke',
  'stop-color',
  'flood-color',
  'lighting-color',
  'color',
];

const NAMED = {
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  yellow: '#ffff00',
  cyan: '#00ffff',
  aqua: '#00ffff',
  magenta: '#ff00ff',
  fuchsia: '#ff00ff',
  gray: '#808080',
  grey: '#808080',
  silver: '#c0c0c0',
  maroon: '#800000',
  olive: '#808000',
  lime: '#00ff00',
  navy: '#000080',
  purple: '#800080',
  teal: '#008080',
  orange: '#ffa500',
};

const RGB = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*(1|1\.0+|100%)\s*)?\)$/i;

const toHex = (n) => Math.min(255, Number(n)).toString(16).padStart(2, '0');

/**
 * Canonical '#rrggbb' for an opaque colour value, or null for anything else
 * (none, currentColor, url(#…), translucent rgba, unknown names).
 * @param {string} value
 */
export function canonicalColor(value) {
  if (typeof value !== 'string' || value.length > 64) return null;
  const trimmed = value.trim();
  const hex = normalizeHexColor(trimmed);
  if (hex) return hex;
  const name = trimmed.toLowerCase();
  if (Object.hasOwn(NAMED, name)) return NAMED[name];
  const rgb = RGB.exec(trimmed);
  return rgb ? `#${toHex(rgb[1])}${toHex(rgb[2])}${toHex(rgb[3])}` : null;
}

const DECLARATION = new RegExp(
  `(^|[;{\\s])(${PAINT_PROPERTIES.join('|')})(\\s*:\\s*)([^;}{!]+)`,
  'gi',
);

/** Collects colour usage counts across one document. */
export function createColorCollector() {
  const counts = new Map();
  const note = (hex) => counts.set(hex, (counts.get(hex) ?? 0) + 1);
  return {
    /** Canonicalise one paint attribute value, counting it. */
    attribute(value) {
      const hex = canonicalColor(value);
      if (!hex) return value;
      note(hex);
      return hex;
    },
    /** Canonicalise paint declarations inside CSS text (style attribute or <style>). */
    css(text) {
      return text.replace(DECLARATION, (match, lead, property, colon, value) => {
        const hex = canonicalColor(value);
        if (!hex) return match;
        note(hex);
        return `${lead}${property}${colon}${hex}`;
      });
    },
    /** Distinct colours, most used first, capped. */
    colors() {
      const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([hex]) => hex);
      return normalizeColorList(sorted);
    },
  };
}
