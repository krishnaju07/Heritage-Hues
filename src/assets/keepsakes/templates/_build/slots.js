/*
 * Slot builders for keepsake templates. A template layout is a list of slots
 * drawn in order. Geometry is format-relative so one layout serves every
 * format of the same shape:
 *
 *   rect: [x, y, w, h]   fractions of the trim box (0…1)
 *   rect: { inset: m }   equal margins of m × the trim's short side
 *   bleed: true          edges that touch the trim run out into the bleed
 *   aspect, anchor       shrink the rect to an aspect (w / h), anchored
 *                        'top' | 'center' | 'left' | 'bottom'
 *
 * Text sizes are fractions of the trim's short side (`size`), optionally
 * clamped in millimetres (`minMm`, `maxMm`) so small print stays readable on a
 * bookmark and quiet on an A4 print.
 *
 * Grounds: a slot whose ground is 'choice' follows the ground the person picks
 * from template.grounds (the first is the default). Text `tone` names the
 * ground the text sits on: 'auto' = whatever the background resolves to,
 * 'choice' = the picked ground (text on a 'choice' panel), or a ground id.
 * `color` is a role of that ground (see grounds.js).
 */

/**
 * @typedef {object} TemplateSlot
 * @property {'background'|'panel'|'printField'|'borderBand'|'frame'|'garmentPlate'|'motifAccent'|'palette'|'rule'|'tasselHole'|'title'|'line'|'eyebrow'|'label'|'description'|'brandMark'} type
 * @property {[number, number, number, number] | { inset: number }} [rect]
 * @property {boolean} [bleed]
 * @property {number} [aspect]
 * @property {'top'|'center'|'left'|'bottom'} [anchor]
 */

const freeze = (slot) => Object.freeze(slot);

/** Whole-canvas ground: a ground id, or 'choice' to follow the person's pick. */
export const background = (ground = 'choice') => freeze({ type: 'background', ground });

/** A flat plaque of a ground ('choice' by default), optionally with an inset gold hairline. */
export const panel = (rect, props = {}) => freeze({ type: 'panel', rect, ground: 'choice', rule: 0, shadow: false, ...props });

/** The project's main region print as a fabric swatch. */
export const printField = (rect, props = {}) => freeze({ type: 'printField', rect, density: 1, shadow: false, ...props });

/**
 * A project border laid straight. `outer` is the side of the box the border's
 * outer (hem) edge faces; motifs stand upright when it is 'bottom'.
 */
export const borderBand = (rect, props = {}) =>
  freeze({ type: 'borderBand', rect, orientation: 'horizontal', outer: 'bottom', ...props });

/** A project border mitred into a frame; `width` is a fraction of the short side. */
export const frame = (rect, props = {}) => freeze({ type: 'frame', rect, width: 0.07, ...props });

/** The garment rendered on a stage. view 'option' follows options.view. */
export const garmentPlate = (rect, props = {}) =>
  freeze({ type: 'garmentPlate', rect, view: 'option', ground: 'stone', padding: 0.08, shadow: true, ...props });

/** The project's signature motif; frame 'circle' sets it in a roundel. */
export const motifAccent = (rect, props = {}) => freeze({ type: 'motifAccent', rect, frame: 'none', ...props });

/** Colour story chips. */
export const palette = (rect, props = {}) =>
  freeze({ type: 'palette', rect, shape: 'square', max: 6, align: 'left', tone: 'auto', ...props });

/** Hairline rule; `ornament` adds a small lozenge at its centre. */
export const rule = (rect, props = {}) => freeze({ type: 'rule', rect, color: 'rule', ornament: false, tone: 'auto', ...props });

/** Eyelet / punch mark for a tassel (only on formats that support one). */
export const tasselHole = (rect) => freeze({ type: 'tasselHole', rect });

/* Text --------------------------------------------------------------------- */

const SERIF_TITLE = { font: 'serif', weight: 500, italic: false, case: 'none', tracking: 0, lineHeight: 1.12 };
const SERIF_LOOK = { font: 'serif', weight: 600, italic: false, case: 'upper', tracking: 0.02, lineHeight: 1.15 };
const EYEBROW = { font: 'sans', weight: 600, italic: false, case: 'upper', tracking: 0.18, lineHeight: 1.2, minMm: 1.7, maxMm: 2.8 };

const text = (type, base, rect, props) =>
  freeze({ type, rect, align: 'left', valign: 'top', rotate: 0, maxLines: 1, color: 'ink', tone: 'auto', ...base, ...props });

/** The look title (project name or the person's own title). */
export const title = (rect, props = {}) => text('title', { ...SERIF_TITLE, size: 0.09, maxLines: 2 }, rect, props);

/** Lookbook-style caps title: "THE PINK CAPE". */
export const lookTitle = (rect, props = {}) => text('title', { ...SERIF_LOOK, size: 0.06, maxLines: 2 }, rect, props);

/** The optional personal line ("Designed by …"); skipped when empty. */
export const line = (rect, props = {}) =>
  text('line', { font: 'serif', weight: 400, italic: true, size: 0.03, minMm: 2.2, maxMm: 4.2, color: 'muted', lineHeight: 1.2 }, rect, props);

/**
 * Small caps label. content: 'season' | 'season-only' | 'garment' | 'garment-season' | 'front' | 'back'.
 */
export const eyebrow = (rect, content, props = {}) => text('eyebrow', { ...EYEBROW, size: 0.02, color: 'goldText', content }, rect, props);

/** Lookbook season tag: gold Playfair caps, "SPRING / SUMMER". */
export const seasonTag = (rect, props = {}) =>
  text(
    'eyebrow',
    { font: 'serif', weight: 600, case: 'upper', tracking: 0.06, lineHeight: 1.2, size: 0.024, minMm: 2.1, maxMm: 3.6, color: 'goldText', content: 'season' },
    rect,
    props,
  );

/**
 * FABRIC / DETAILS block: caps serif heading over serif body.
 * content: 'fabric' | 'details' | 'notes' (both, flowing one after the other).
 */
export const label = (rect, content, props = {}) =>
  text(
    'label',
    { font: 'serif', weight: 400, size: 0.024, minMm: 2, maxMm: 3.4, lineHeight: 1.35, maxLines: 4, headingColor: 'goldText', content },
    rect,
    props,
  );

/** The look description (or the garment's own one-line description). */
export const description = (rect, props = {}) =>
  text('description', { font: 'serif', weight: 400, size: 0.024, minMm: 2, maxMm: 3.6, lineHeight: 1.45, maxLines: 6 }, rect, props);

/** "Heritage Hues · Nilaya Creative" lockup — digital tier only. layout: 'inline' | 'stacked'. */
export const brandMark = (rect, props = {}) =>
  text('brandMark', { font: 'sans', weight: 600, size: 0.016, minMm: 1.5, maxMm: 2.2, color: 'muted', layout: 'inline', tracking: 0.2 }, rect, props);
