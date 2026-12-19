/*
 * Template layout → pixel boxes. Pure: no canvas, no images, so it is cheap to
 * call on every preview and easy to test.
 */
import { getTemplateLayout, getTierSize } from '@/assets/keepsakes';
import { AppError } from '@/utils';

const EPS = 1e-6;

/**
 * Canvas size for a format and tier; with `width`, the same aspect scaled to that width.
 * @param {import('@/assets/keepsakes/formats.js').KeepsakeFormat} format
 * @param {'digital'|'print'} tier
 * @param {number} [width]
 * @returns {{ width: number, height: number }}
 */
export function getKeepsakeCanvasSize(format, tier, width) {
  const size = getTierSize(format, tier);
  if (!size) throw new AppError('keepsake/print-unavailable', `${format.name} is a screen keepsake and has no print version.`);
  if (!Number.isFinite(width) || width <= 0) return { width: size.width, height: size.height };
  const w = Math.max(1, Math.round(width));
  return { width: w, height: Math.max(1, Math.round((w * size.height) / size.width)) };
}

/** The ground a 'choice' slot resolves to: the person's pick when the template offers it. */
export function resolveGroundChoice(template, requested) {
  return template.grounds.includes(requested) ? requested : template.grounds[0];
}

/**
 * Fit a box inside another at an aspect ratio, anchored.
 * @param {{ x: number, y: number, width: number, height: number }} box
 * @param {number} aspect width / height
 * @param {'top'|'center'|'left'|'bottom'} [anchor]
 */
export function fitAspect(box, aspect, anchor = 'center') {
  const width = Math.min(box.width, box.height * aspect);
  const height = width / aspect;
  const centreX = box.x + (box.width - width) / 2;
  const centreY = box.y + (box.height - height) / 2;
  return {
    x: anchor === 'left' ? box.x : centreX,
    y: anchor === 'top' ? box.y : anchor === 'bottom' ? box.y + box.height - height : centreY,
    width,
    height,
  };
}

/** Slot rect → px box inside the trim; bleed slots run edges that touch the trim out to the canvas edge. */
export function resolveSlotBox(slot, trim, canvas, short) {
  const rect = slot.rect ?? [0, 0, 1, 1];
  let box;
  if (Array.isArray(rect)) {
    const [rx, ry, rw, rh] = rect;
    box = { x: trim.x + rx * trim.width, y: trim.y + ry * trim.height, width: rw * trim.width, height: rh * trim.height };
  } else {
    const m = (rect.inset ?? 0) * short;
    box = { x: trim.x + m, y: trim.y + m, width: trim.width - 2 * m, height: trim.height - 2 * m };
  }
  if (Number.isFinite(slot.aspect) && slot.aspect > 0) box = fitAspect(box, slot.aspect, slot.anchor);
  if (!slot.bleed) return box;

  let { x, y } = box;
  let right = box.x + box.width;
  let bottom = box.y + box.height;
  if (Math.abs(x - trim.x) < EPS) x = 0;
  if (Math.abs(y - trim.y) < EPS) y = 0;
  if (Math.abs(right - (trim.x + trim.width)) < EPS) right = canvas.width;
  if (Math.abs(bottom - (trim.y + trim.height)) < EPS) bottom = canvas.height;
  return { x, y, width: right - x, height: bottom - y };
}

/** Text size in px: a fraction of the short side, clamped in millimetres when asked. */
export function resolveFontPx(slot, short, pxPerMm) {
  if (!Number.isFinite(slot.size)) return 0;
  let px = slot.size * short;
  if (Number.isFinite(slot.minMm)) px = Math.max(px, slot.minMm * pxPerMm);
  if (Number.isFinite(slot.maxMm)) px = Math.min(px, slot.maxMm * pxPerMm);
  return px;
}

/**
 * Whether a slot is drawn for this format, tier and options. The brand slot is digital only, unless the
 * keepsake is signed: then it carries the signature line on print keepsakes too.
 */
export function isSlotIncluded(slot, { format, tier, options, signed = false }) {
  if (slot.type === 'brandMark') return tier === 'digital' || signed;
  if (slot.type === 'tasselHole') return Boolean(format.features?.tasselHole) && options?.tasselHole !== false;
  return true;
}

/**
 * @typedef {object} ResolvedLayout
 * @property {number} width                 canvas px
 * @property {number} height
 * @property {'digital'|'print'} tier
 * @property {number} bleed                 px on each side (0 for digital)
 * @property {{ x: number, y: number, width: number, height: number }} trim
 * @property {number} short                 trim short side, px
 * @property {number} pxPerMm               physical (print) or perceived (screen) px per mm
 * @property {string} ground                the picked ground ('choice' slots)
 * @property {string} backgroundGround      the ground under 'auto' text
 * @property {Array<object>} slots          template slots + box, ground, tone, fontPx
 */

/**
 * Resolve a template layout for a format at a canvas size.
 * @param {object} format   KeepsakeFormat
 * @param {object} template KeepsakeTemplate
 * @param {{ width?: number, height?: number, tier?: 'digital'|'print', options?: { background?: string, tasselHole?: boolean },
 *   signed?: boolean }} [params]  signed: the request carries a signature (keeps the brand slot on print)
 * @returns {ResolvedLayout}
 */
export function resolveKeepsakeLayout(format, template, { width, height, tier = 'digital', options = {}, signed = false } = {}) {
  const slotsSpec = getTemplateLayout(template, format);
  if (!slotsSpec) throw new AppError('keepsake/no-layout', `${template?.name ?? 'This template'} is not available for ${format?.name ?? 'this format'}.`);

  // Always size through the tier (it refuses print on screen-only formats); an
  // explicit width × height (an existing canvas) wins.
  const tierSize = getKeepsakeCanvasSize(format, tier, width);
  const canvas = Number.isFinite(width) && Number.isFinite(height) ? { width, height } : tierSize;
  let bleed = 0;
  let pxPerMm = 0;
  if (tier === 'print') {
    pxPerMm = canvas.width / (format.widthMm + 2 * format.bleedMm);
    bleed = format.bleedMm * pxPerMm;
  }
  const trim = { x: bleed, y: bleed, width: canvas.width - 2 * bleed, height: canvas.height - 2 * bleed };
  const short = Math.min(trim.width, trim.height);
  if (tier !== 'print') pxPerMm = short / format.referenceMm;

  const ground = resolveGroundChoice(template, options.background);
  const groundOf = (value) => (value === 'choice' ? ground : value);
  const backgroundSlot = slotsSpec.find((s) => s.type === 'background');
  const backgroundGround = backgroundSlot ? groundOf(backgroundSlot.ground) : 'paper';
  const toneOf = (tone) => (tone === 'auto' || !tone ? backgroundGround : groundOf(tone));

  const slots = slotsSpec
    .filter((slot) => isSlotIncluded(slot, { format, tier, options, signed }))
    .map((slot, index) => ({
      ...slot,
      index,
      box: slot.type === 'background' ? { x: 0, y: 0, width: canvas.width, height: canvas.height } : resolveSlotBox(slot, trim, canvas, short),
      ground: slot.ground ? groundOf(slot.ground) : undefined,
      tone: toneOf(slot.tone),
      fontPx: resolveFontPx(slot, short, pxPerMm),
    }));

  return { width: canvas.width, height: canvas.height, tier, bleed, trim, short, pxPerMm, ground, backgroundGround, slots };
}
