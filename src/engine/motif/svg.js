/*
 * Library motif → standalone SVG markup with the four colour slots resolved.
 * The markup is built from data, so every attribute value is escaped and every
 * colour is re-serialised as hex: nothing from a document reaches the SVG raw.
 */
import { COLOR_SLOTS } from '@/constants';
import { toHex } from '../color/index.js';
import { formatNumber } from '../geometry/index.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const FALLBACK_COLOR = '#211c1a';

/** Escape a value for use inside a double- or single-quoted XML attribute. */
export function escapeAttribute(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** @param {unknown} motif */
export function isMotifDef(motif) {
  return (
    Boolean(motif) &&
    typeof motif === 'object' &&
    Array.isArray(motif.size) &&
    motif.size.length === 2 &&
    motif.size.every((n) => Number.isFinite(n) && n > 0) &&
    Array.isArray(motif.shapes)
  );
}

/**
 * Final hex colour per slot: the override when it is a valid colour, else the motif default.
 * @param {{ defaultColors?: Record<string, string> }} motif
 * @param {Partial<Record<string, string>>} [colors]
 * @returns {Record<'primary'|'secondary'|'accent'|'ink', string>}
 */
export function resolveMotifColors(motif, colors) {
  const palette = {};
  for (const slot of COLOR_SLOTS) {
    palette[slot] = toHex(colors?.[slot]) ?? toHex(motif?.defaultColors?.[slot]) ?? FALLBACK_COLOR;
  }
  return palette;
}

function paintFor(slot, palette) {
  return typeof slot === 'string' && Object.hasOwn(palette, slot) ? palette[slot] : 'none';
}

function shapeMarkup(shape, palette) {
  if (!shape || typeof shape.d !== 'string' || shape.d.length === 0) return '';
  const attrs = [`d="${escapeAttribute(shape.d)}"`, `fill="${paintFor(shape.fill, palette)}"`];
  if (shape.fillRule === 'evenodd' || shape.fillRule === 'nonzero') attrs.push(`fill-rule="${shape.fillRule}"`);
  const stroke = paintFor(shape.stroke, palette);
  if (stroke !== 'none') {
    const width = Number.isFinite(shape.strokeWidth) && shape.strokeWidth > 0 ? shape.strokeWidth : 1;
    attrs.push(`stroke="${stroke}"`, `stroke-width="${formatNumber(width)}"`);
    attrs.push('stroke-linejoin="round"', 'stroke-linecap="round"');
  }
  if (Number.isFinite(shape.opacity) && shape.opacity < 1) {
    attrs.push(`opacity="${formatNumber(Math.max(0, shape.opacity))}"`);
  }
  return `<path ${attrs.join(' ')}/>`;
}

/**
 * Standalone SVG markup for a library motif.
 *
 * @param {{ size: [number, number], shapes: object[], defaultColors?: object }} motif MotifDef (§6)
 * @param {Partial<Record<'primary'|'secondary'|'accent'|'ink', string>>} [colors] slot overrides
 * @param {{ width?: number, height?: number }} [size] rendered size in px (defaults to the viewBox size)
 * @returns {string}
 */
export function buildMotifSvg(motif, colors, { width, height } = {}) {
  if (!isMotifDef(motif)) throw new TypeError('buildMotifSvg needs a motif definition with size and shapes');
  const [vbW, vbH] = motif.size;
  const palette = resolveMotifColors(motif, colors);
  const attrs = [`xmlns="${SVG_NS}"`, `viewBox="0 0 ${formatNumber(vbW)} ${formatNumber(vbH)}"`];
  if (Number.isFinite(width) && width > 0) attrs.push(`width="${formatNumber(width)}"`);
  if (Number.isFinite(height) && height > 0) attrs.push(`height="${formatNumber(height)}"`);
  attrs.push('preserveAspectRatio="xMidYMid meet"');
  const body = motif.shapes.map((shape) => shapeMarkup(shape, palette)).join('');
  return `<svg ${attrs.join(' ')}>${body}</svg>`;
}
