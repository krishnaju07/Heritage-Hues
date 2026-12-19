/*
 * The keepsake signature: a closing line every downloaded keepsake carries
 * ("The inspiration is ours. The expression is yours."), optionally led by the
 * Nilaya door mark. The engine stays pure: callers pass the words and the mark
 * as data (BRAND.keepsakeSignature, DOOR_MARK); this module sanitises them,
 * loads the italic face and draws them.
 */
import { INK_DARK, INK_LIGHT, toHex } from '@/engine/color';
import { getPath2D } from '@/engine/geometry';
import { reportError } from '@/utils/errors.js';
import { sanitizeText } from '@/utils/text.js';

/** Longest signature line drawn (characters, after sanitising). */
export const SIGNATURE_TEXT_LIMIT = 120;
/** The face the line is set in. */
export const SIGNATURE_FONT_FACE = 'italic 400 48px "Playfair Display Variable"';
const SIGNATURE_FAMILY = '"Playfair Display Variable", "Playfair Display", Georgia, serif';
const PATH_DATA = /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,+\-\s]{1,4000}$/;
const VIEWBOX = /^\s*-?[\d.]+(?:[\s,]+-?[\d.]+){3}\s*$/;
/** Pill behind the line when the field under it is too busy for plain ink. */
const PILL_OPACITY = 0.85;

/**
 * @typedef {{ viewBox: string, frame: string, threshold?: string, door: string, colors?: { frame?: string, door?: string } }} SignatureMark
 *   DOOR_MARK from '@/assets/brand/doorMark.js' (paths in viewBox units)
 * @typedef {{ text: string, mark: SignatureMark | null }} Signature
 */

/** viewBox numbers from 'minX minY width height' (or an already normalised box). */
function readViewBox(viewBox) {
  if (viewBox && typeof viewBox === 'object') {
    const { minX, minY, width, height } = viewBox;
    return [minX, minY, width, height].every(Number.isFinite) ? [minX, minY, width, height] : null;
  }
  if (typeof viewBox !== 'string' || !VIEWBOX.test(viewBox)) return null;
  return viewBox.trim().split(/[\s,]+/).map(Number);
}

function normalizeMark(mark) {
  if (!mark || typeof mark !== 'object') return null;
  const { frame, door, threshold, colors } = mark;
  const box = readViewBox(mark.viewBox);
  if (!box) return null;
  const [minX, minY, width, height] = box;
  if (!(width > 0 && height > 0)) return null;
  const path = (d) => (typeof d === 'string' && PATH_DATA.test(d) ? d : null);
  if (!path(frame) || !path(door)) return null;
  return Object.freeze({
    viewBox: { minX, minY, width, height },
    frame,
    door,
    threshold: path(threshold),
    colors: Object.freeze({ frame: toHex(colors?.frame) ?? INK_DARK, door: toHex(colors?.door) ?? '#b05c37' }),
  });
}

/**
 * Validate a signature request: sanitised text (control characters stripped, whitespace collapsed,
 * capped at SIGNATURE_TEXT_LIMIT) and a well-formed mark. Null when there is nothing to draw.
 * @param {{ text?: unknown, mark?: unknown } | null | undefined} signature
 * @returns {Signature | null}
 */
export function normalizeSignature(signature) {
  if (!signature || typeof signature !== 'object') return null;
  const text = sanitizeText(signature.text, SIGNATURE_TEXT_LIMIT);
  if (!text) return null;
  return Object.freeze({ text, mark: normalizeMark(signature.mark) });
}

let fontPending = null;

/** Wait for the italic face (canvas text falls back silently otherwise). Never rejects. */
export function ensureSignatureFont() {
  if (typeof document === 'undefined' || typeof document.fonts?.load !== 'function') return Promise.resolve(false);
  fontPending ??= document.fonts
    .load(SIGNATURE_FONT_FACE)
    .then((faces) => faces.length > 0)
    .catch((error) => {
      reportError(error, 'signature font');
      fontPending = null;
      return false;
    });
  return fontPending;
}

/** CSS font of the signature line at a size. */
export const signatureFont = (px) => `italic 400 ${Math.max(1, px).toFixed(2)}px ${SIGNATURE_FAMILY}`;

/**
 * Draw the door mark into a box (px), keeping its aspect.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} mark  normalised mark
 * @param {{ x: number, y: number, size: number }} box  size = height in px
 * @param {{ frame?: string, door?: string }} [colors]  overrides (the frame follows the ink on dark fields)
 */
export function drawSignatureMark(ctx, mark, { x, y, size }, colors = {}) {
  const { minX, minY, width, height } = mark.viewBox;
  const k = size / height;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-minX, -minY);
  ctx.fillStyle = colors.frame ?? mark.colors.frame;
  ctx.fill(getPath2D(mark.frame));
  if (mark.threshold) {
    ctx.globalAlpha *= 0.55;
    ctx.fill(getPath2D(mark.threshold));
    ctx.globalAlpha /= 0.55;
  }
  ctx.fillStyle = colors.door ?? mark.colors.door;
  ctx.fill(getPath2D(mark.door));
  ctx.restore();
  return (width / height) * size;
}

/**
 * Width of a signature line (mark + gap + text) at a text size.
 * @returns {{ width: number, markSize: number, gap: number, textWidth: number }}
 */
export function measureSignature(ctx, signature, px, markSize) {
  ctx.font = signatureFont(px);
  const textWidth = ctx.measureText(signature.text).width;
  const mark = signature.mark ? markSize : 0;
  const markWidth = signature.mark ? (signature.mark.viewBox.width / signature.mark.viewBox.height) * mark : 0;
  const gap = signature.mark ? px * 0.55 : 0;
  return { width: markWidth + gap + textWidth, markSize: mark, markWidth, gap, textWidth };
}

/**
 * Luminance statistics of the pixels under a band, and the ink that reads on them.
 * @param {Uint8ClampedArray} data RGBA
 * @returns {{ ink: string, pill: string|null }} pill: background colour for a pill when plain ink would
 *   lose contrast on part of the field (busy prints), null when plain ink reads everywhere
 */
export function chooseSignatureInk(data) {
  const lums = [];
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 8) continue;
    lums.push(0.2126 * LINEAR[data[i]] + 0.7152 * LINEAR[data[i + 1]] + 0.0722 * LINEAR[data[i + 2]]);
  }
  if (lums.length === 0) return { ink: INK_DARK, pill: null };
  const contrastWith = (inkLum) => (l) => (Math.max(l, inkLum) + 0.05) / (Math.min(l, inkLum) + 0.05);
  const dark = contrastWith(DARK_LUM);
  const light = contrastWith(LIGHT_LUM);
  // The ink with the better median contrast, then: does it fall under 3:1 on a noticeable share of the field?
  const sorted = [...lums].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const ink = dark(median) >= light(median) ? INK_DARK : INK_LIGHT;
  const contrast = ink === INK_DARK ? dark : light;
  const weak = lums.filter((l) => contrast(l) < 3).length / lums.length;
  return { ink, pill: weak > 0.06 ? (ink === INK_DARK ? INK_LIGHT : INK_DARK) : null };
}

/** sRGB byte → linear light, for WCAG relative luminance. */
const LINEAR = Float32Array.from({ length: 256 }, (_, v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const luminanceOfHex = (hex) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * LINEAR[(n >> 16) & 255] + 0.7152 * LINEAR[(n >> 8) & 255] + 0.0722 * LINEAR[n & 255];
};
const DARK_LUM = luminanceOfHex(INK_DARK);
const LIGHT_LUM = luminanceOfHex(INK_LIGHT);

/**
 * Draw a one-line signature centred in a band (px): mark, then the italic text, shrunk to fit the width.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Signature} signature  normalised
 * @param {{ x: number, y: number, width: number, height: number }} band
 * @param {{ px: number, markSize?: number, ink: string, pill?: string|null, align?: 'center'|'left'|'right',
 *   markColors?: { frame?: string, door?: string } }} style  markColors: the door mark's frame follows a light
 *   ink by default (a charcoal frame would vanish on a dark field)
 * @returns {{ x: number, y: number, width: number, height: number }} the area drawn
 */
export function paintSignatureLine(ctx, signature, band, { px, markSize = px * 1.25, ink, pill = null, align = 'center', markColors }) {
  let size = px;
  let mark = markSize;
  let m = measureSignature(ctx, signature, size, mark);
  for (let i = 0; i < 24 && m.width > band.width && size > 4; i += 1) {
    size *= 0.95;
    mark *= 0.95;
    m = measureSignature(ctx, signature, size, mark);
  }
  const height = Math.max(m.markSize, size * 1.25);
  const left = align === 'left' ? band.x : align === 'right' ? band.x + band.width - m.width : band.x + (band.width - m.width) / 2;
  const top = band.y + (band.height - height) / 2;
  ctx.save();
  if (pill) {
    const padX = size * 0.7;
    const padY = size * 0.32;
    ctx.globalAlpha = PILL_OPACITY;
    ctx.fillStyle = pill;
    ctx.beginPath();
    const r = (height + padY * 2) / 2;
    if (typeof ctx.roundRect === 'function') ctx.roundRect(left - padX, top - padY, m.width + padX * 2, height + padY * 2, r);
    else ctx.rect(left - padX, top - padY, m.width + padX * 2, height + padY * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  let x = left;
  if (signature.mark) {
    const colors = markColors ?? (ink === INK_LIGHT ? { frame: ink } : {});
    x += drawSignatureMark(ctx, signature.mark, { x, y: top + (height - m.markSize) / 2, size: m.markSize }, colors);
    x += m.gap;
  }
  ctx.font = signatureFont(size);
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(signature.text, x, top + height / 2 + size * 0.04);
  ctx.restore();
  return { x: left, y: top, width: m.width, height };
}
