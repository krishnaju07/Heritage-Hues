/*
 * Keepsake formats (docs/ARCHITECTURE.md §8.9). Pure data plus the small unit
 * helpers that derive pixel sizes from millimetres, so the numbers printed on
 * the order form and the pixels in the file can never disagree.
 */

export const MM_PER_INCH = 25.4;
/** Print-ready keepsakes are rendered at 300 dpi. */
export const PRINT_DPI = 300;
/** Bleed added on every side of a printed keepsake. */
export const PRINT_BLEED_MM = 3;
/**
 * Screen keepsakes have no physical size; their small text is sized as if seen
 * about 70 mm wide (a phone held at reading distance).
 */
export const SCREEN_REFERENCE_MM = 70;

const inches = (value) => Math.round(value * MM_PER_INCH * 100) / 100;

/**
 * Millimetres to whole pixels at a given resolution.
 * @param {number} mm
 * @param {number} [dpi]
 */
export function mmToPx(mm, dpi = PRINT_DPI) {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

/**
 * Pixel size of a printed sheet: trim plus bleed on every side, at `dpi`.
 * @param {number} widthMm  trim width
 * @param {number} heightMm trim height
 * @param {number} bleedMm  bleed on each side
 * @param {number} [dpi]
 * @returns {{ width: number, height: number }}
 */
export function printPixelSize(widthMm, heightMm, bleedMm, dpi = PRINT_DPI) {
  return { width: mmToPx(widthMm + 2 * bleedMm, dpi), height: mmToPx(heightMm + 2 * bleedMm, dpi) };
}

/**
 * Layout family for an aspect ratio (width / height). Templates provide one
 * layout per shape, so every format gets every template.
 * @param {number} aspect
 * @returns {'strip'|'tall'|'portrait'|'square'|'landscape'}
 */
export function shapeForAspect(aspect) {
  if (aspect <= 0.4) return 'strip';
  if (aspect <= 0.62) return 'tall';
  if (aspect < 0.95) return 'portrait';
  if (aspect <= 1.05) return 'square';
  return 'landscape';
}

/**
 * @typedef {object} KeepsakeFormat
 * @property {string} id
 * @property {string} name
 * @property {'print'|'digital'} kind      'print' formats can also be printed; 'digital' are screen-only
 * @property {'strip'|'tall'|'portrait'|'square'|'landscape'} shape
 * @property {string} sizeLabel            "2 × 6 in · 51 × 152 mm" or "1290 × 2796 px"
 * @property {string} description          one line for the picker
 * @property {number|null} widthMm         trim size (null for screen-only formats)
 * @property {number|null} heightMm
 * @property {number} bleedMm
 * @property {number} referenceMm          physical (or perceived) short side, for small-text sizing
 * @property {number} printUnitsAcross     garment units a print spans across the short side
 * @property {{ width: number, height: number }} digital   free, screen-resolution, branded
 * @property {{ width: number, height: number }} [print]   300 dpi including bleed
 * @property {{ tasselHole?: boolean }} features
 */

/** @param {object} spec */
function paperFormat(spec) {
  const { widthMm, heightMm } = spec;
  return Object.freeze({
    kind: 'print',
    bleedMm: PRINT_BLEED_MM,
    referenceMm: Math.min(widthMm, heightMm),
    features: Object.freeze({}),
    ...spec,
    shape: shapeForAspect(widthMm / heightMm),
    digital: Object.freeze(spec.digital),
    print: Object.freeze(printPixelSize(widthMm, heightMm, PRINT_BLEED_MM)),
  });
}

/** @param {object} spec */
function screenFormat(spec) {
  const { width, height } = spec.digital;
  return Object.freeze({
    kind: 'digital',
    widthMm: null,
    heightMm: null,
    bleedMm: 0,
    referenceMm: SCREEN_REFERENCE_MM,
    features: Object.freeze({}),
    sizeLabel: `${width} × ${height} px`,
    ...spec,
    shape: shapeForAspect(width / height),
    digital: Object.freeze(spec.digital),
  });
}

/** Display order: paper keepsakes first, then screen keepsakes. */
export const KEEPSAKE_FORMATS = Object.freeze([
  paperFormat({
    id: 'bookmark',
    name: 'Bookmark',
    sizeLabel: '2 × 6 in · 51 × 152 mm',
    description: 'A slim marker for the book you are reading, with a tassel hole.',
    widthMm: inches(2),
    heightMm: inches(6),
    printUnitsAcross: 260,
    digital: { width: 600, height: 1800 },
    features: Object.freeze({ tasselHole: true }),
  }),
  paperFormat({
    id: 'postcard',
    name: 'Postcard',
    sizeLabel: '6 × 4 in · 152 × 102 mm',
    description: 'A landscape card to send, pin or keep in a journal.',
    widthMm: inches(6),
    heightMm: inches(4),
    printUnitsAcross: 360,
    digital: { width: 1800, height: 1200 },
  }),
  paperFormat({
    id: 'mini-print',
    name: 'Mini frame print',
    sizeLabel: '5 × 7 in · 127 × 178 mm',
    description: 'Made for a small frame on a desk or a shelf.',
    widthMm: inches(5),
    heightMm: inches(7),
    printUnitsAcross: 440,
    digital: { width: 1500, height: 2100 },
  }),
  paperFormat({
    id: 'magnet',
    name: 'Magnet',
    sizeLabel: '3 × 3 in · 76 × 76 mm',
    description: 'A square keepsake for the fridge or a pin board.',
    widthMm: inches(3),
    heightMm: inches(3),
    printUnitsAcross: 300,
    digital: { width: 1080, height: 1080 },
  }),
  paperFormat({
    id: 'a5-print',
    name: 'A5 art print',
    sizeLabel: 'A5 · 148 × 210 mm',
    description: 'A gallery-style art print for a medium frame.',
    widthMm: 148,
    heightMm: 210,
    printUnitsAcross: 500,
    digital: { width: 1240, height: 1748 },
  }),
  paperFormat({
    id: 'a4-print',
    name: 'A4 art print',
    sizeLabel: 'A4 · 210 × 297 mm',
    description: 'The largest art print, for a wall frame.',
    widthMm: 210,
    heightMm: 297,
    printUnitsAcross: 620,
    digital: { width: 1240, height: 1754 },
  }),
  screenFormat({
    id: 'wallpaper',
    name: 'Phone wallpaper',
    description: 'Lock and home screen; the clock area is left calm.',
    printUnitsAcross: 340,
    digital: { width: 1290, height: 2796 },
  }),
  screenFormat({
    id: 'social-card',
    name: 'Social card',
    description: 'A 4:5 post for sharing your design.',
    printUnitsAcross: 440,
    digital: { width: 1080, height: 1350 },
  }),
  screenFormat({
    id: 'story',
    name: 'Story',
    description: 'A full-screen 9:16 story.',
    printUnitsAcross: 380,
    digital: { width: 1080, height: 1920 },
  }),
]);

export const KEEPSAKE_FORMAT_IDS = Object.freeze(KEEPSAKE_FORMATS.map((f) => f.id));

/** Picker groups: paper keepsakes (printable at home or by a shop) and screen keepsakes. */
export const KEEPSAKE_FORMAT_GROUPS = Object.freeze([
  Object.freeze({ id: 'paper', label: 'To print', formats: Object.freeze(KEEPSAKE_FORMATS.filter((f) => f.kind === 'print')) }),
  Object.freeze({ id: 'screen', label: 'For screens', formats: Object.freeze(KEEPSAKE_FORMATS.filter((f) => f.kind === 'digital')) }),
]);

const byId = new Map(KEEPSAKE_FORMATS.map((f) => [f.id, f]));

/**
 * @param {string} id
 * @returns {KeepsakeFormat | null}
 */
export function getKeepsakeFormat(id) {
  return byId.get(id) ?? null;
}

/**
 * Pixel size of a format for a tier. Print tier exists only for paper formats.
 * @param {KeepsakeFormat} format
 * @param {'digital'|'print'} tier
 * @returns {{ width: number, height: number } | null}
 */
export function getTierSize(format, tier) {
  if (tier === 'print') return format.print ?? null;
  return format.digital;
}
