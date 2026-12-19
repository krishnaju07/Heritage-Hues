/*
 * The built-in sample collection (docs/ARCHITECTURE.md §7.5): Rupa V, "Hues Collection 1 —
 * Where Ajrakh Meets Kalamkari". Photographs are cropped from the PDF's page images by
 * scripts/qa/lookbook/extract.mjs (pages extracted with scripts/assets/pdf_pages_to_png.py);
 * texts are verbatim (see looks.js); remix designs live in ./remixes.
 * Everything exported here is deeply frozen: callers clone before editing (structuredClone).
 */
import { ARCHIVE_IMAGE_FILES, LOOK_IMAGE_FILES } from './images.js';
import { ARCHIVE_TEXTS } from './archive.js';
import { LOOK_TEXTS } from './looks.js';
import { LOOK_REMIXES, STUDIO_EXTRA_ENTRIES } from './remixes/index.js';

export const SAMPLE_COLLECTION_SLUG = 'where-ajrakh-meets-kalamkari';
export const SAMPLE_COLLECTION_ID = `col_${SAMPLE_COLLECTION_SLUG}`;

const DESIGNER = 'Rupa V';
const SERIES = 'Hues Collection 1';
const IMAGE_KINDS = ['hero', 'portrait', 'detail', 'walk'];

// Cover (PDF page 1) and closing (page 13), verbatim.
const INTRO =
  'Two storied craft traditions converge in a study of colour, line and movement. On one side, Ajrakh brings crisp geometric rhythm, repeating stars, and earthy resist-printed depth; on the other, Kalamkari lends fluid botanical storytelling, delicate vines, and expressive hand-drawn detail.';
const CLOSING_PARTS = {
  title: 'Where dye settles into memory.',
  line: 'Old hands, living lines, and colour that stays, long after the movement slows.',
  signoff: 'Fin.',
};

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

/** Integrity of the static data: a missing piece is a build mistake, so fail loudly at load. */
function required(value, what) {
  if (!value) throw new Error(`[lookbook] missing ${what}`);
  return value;
}

/** LookMeta (§4.2) a remixed project starts with, credited to the source look. */
function lookMetaFor(text) {
  return {
    description: text.description,
    fabric: text.fabric.join(' · '),
    details: text.details.join('\n'), // multiline field, one detail per line (as model/design.js)
    season: text.season,
    notes: `Remixed from Look ${text.number} — ${text.title}, ${SERIES} by ${DESIGNER}.`,
  };
}

function buildLook(text) {
  const files = required(LOOK_IMAGE_FILES[text.number], `images for look ${text.number}`);
  const remix = required(LOOK_REMIXES[text.number], `remix for look ${text.number}`);
  const images = Object.fromEntries(
    IMAGE_KINDS.map((kind) => [
      kind,
      { ...required(files[kind], `${kind} image of look ${text.number}`), alt: text.alt[kind] },
    ]),
  );
  return {
    number: text.number,
    title: text.title,
    description: text.description,
    fabric: [...text.fabric],
    details: [...text.details],
    season: text.season,
    images,
    remix: {
      garmentId: remix.garmentId,
      name: remix.name,
      printPresetId: remix.printPresetId,
      design: { ...remix.design, look: lookMetaFor(text) },
    },
  };
}

function buildArchivePattern(text) {
  const file = required(ARCHIVE_IMAGE_FILES[text.number], `archive image ${text.number}`);
  return {
    number: text.number,
    caption: text.caption,
    name: text.name,
    image: { ...file, alt: text.alt },
    printPresetId: `archive-${text.number}`,
  };
}

const ARCHIVE = ARCHIVE_TEXTS.map(buildArchivePattern);

function buildExtra(entry) {
  const pattern = required(
    ARCHIVE.find((p) => p.number === entry.archiveNumber),
    `archive pattern ${entry.archiveNumber}`,
  );
  return {
    id: entry.id,
    title: entry.title,
    description: entry.description,
    archiveNumber: entry.archiveNumber,
    printPresetId: entry.printPresetId,
    image: pattern.image,
    remix: {
      garmentId: entry.remix.garmentId,
      name: entry.remix.name,
      printPresetId: entry.printPresetId,
      design: {
        ...entry.remix.design,
        look: {
          description: entry.description,
          fabric: '',
          details: '',
          season: 'festive',
          notes: `Inspired by Print Archive ${entry.archiveNumber} (${pattern.name}), ${SERIES} by ${DESIGNER}.`,
        },
      },
    },
  };
}

/**
 * @typedef {{ src: string, width: number, height: number, alt: string }} LookImage
 * @typedef {{ garmentId: string, name: string, printPresetId: string|null, design: object }} LookRemix
 *   design = partial Project (§4.2): palette, regions, borders, motifs, fabric, look
 * @typedef {object} SampleLook
 * @property {string} number  @property {string} title  @property {string} description
 * @property {string[]} fabric  @property {string[]} details  @property {string} season  SEASON_IDS
 * @property {{ hero: LookImage, portrait: LookImage, detail: LookImage, walk: LookImage }} images
 * @property {LookRemix} remix
 * @typedef {{ number: string, caption: string, name: string, image: LookImage, printPresetId: string }} ArchivePattern
 * @typedef {object} SampleCollection
 * @property {string} id  @property {string} slug  @property {string} series  @property {string} name
 * @property {string} subtitle  @property {string} designer  @property {string} intro
 * @property {string} closing  @property {{ title: string, line: string, signoff: string }} closingParts
 * @property {SampleLook[]} looks  @property {ArchivePattern[]} archive
 */

/** @type {SampleCollection} */
export const SAMPLE_COLLECTION = deepFreeze({
  id: SAMPLE_COLLECTION_ID,
  slug: SAMPLE_COLLECTION_SLUG,
  series: SERIES,
  name: 'Where Ajrakh Meets Kalamkari',
  subtitle: 'Sacred Geometry & Hand-Drawn Lore',
  designer: DESIGNER,
  intro: INTRO,
  closing: `${CLOSING_PARTS.title} ${CLOSING_PARTS.line}`,
  closingParts: CLOSING_PARTS,
  looks: LOOK_TEXTS.map(buildLook),
  archive: ARCHIVE,
});

/** Designs that extend the collection onto drapes (not looks): saree and dupatta. */
export const STUDIO_EXTRAS = deepFreeze(STUDIO_EXTRA_ENTRIES.map(buildExtra));

/** Look numbers in collection order: ['01', …, '10']. */
export const SAMPLE_LOOK_NUMBERS = Object.freeze(
  SAMPLE_COLLECTION.looks.map((look) => look.number),
);

const LOOKS_BY_NUMBER = new Map(SAMPLE_COLLECTION.looks.map((look) => [look.number, look]));
const EXTRAS_BY_ID = new Map(STUDIO_EXTRAS.map((extra) => [extra.id, extra]));

/**
 * Canonical two-digit look number for untrusted input (URL params such as `?remix=1`).
 * Accepts 1, '1', '01', ' 07 '; anything else, or a number with no look, gives null.
 * @param {unknown} value
 * @returns {string|null}
 */
export function normalizeLookNumber(value) {
  let text;
  if (typeof value === 'number') text = Number.isInteger(value) ? String(value) : '';
  else if (typeof value === 'string') text = value.trim();
  else return null;
  if (!/^\d{1,2}$/.test(text)) return null;
  const number = text.padStart(2, '0');
  return LOOKS_BY_NUMBER.has(number) ? number : null;
}

/**
 * A sample look by number.
 * @param {unknown} number 1…10 as a number or string ('7', '07')
 * @returns {object|null} SampleLook (§7.5), frozen
 */
export function getSampleLook(number) {
  const key = normalizeLookNumber(number);
  return key ? LOOKS_BY_NUMBER.get(key) : null;
}

/**
 * A studio extra by id ('archive-09-saree', 'archive-10-dupatta').
 * @param {unknown} id
 * @returns {object|null}
 */
export function getStudioExtra(id) {
  return typeof id === 'string' ? (EXTRAS_BY_ID.get(id) ?? null) : null;
}
