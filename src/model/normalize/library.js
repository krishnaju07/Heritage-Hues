import { CAPS, SEASON_IDS, UPLOAD_TYPES } from '@/constants';
import { isSafeImageDataUrl } from '@/utils';
import {
  boundedEntries,
  isIdWithPrefix,
  isPlainObject,
  normalizeHexColor,
  readEnum,
  readIsoDate,
  readMultiline,
  readNumber,
  readOwn,
  readText,
} from '../internal/fields.js';
import { NAME_LENGTH } from './motif.js';
import { normalizeSlotColors, normalizeSource } from './source.js';

export const DEFAULT_COLLECTION_NAME = 'Untitled collection';
export const DEFAULT_ASSET_NAME = 'Untitled upload';

/** Distinct colours kept per vector asset (recolour map keys). */
export const MAX_ASSET_COLORS = 24;

/** Vector intrinsic sizes are clamped here (viewBox units). */
const VECTOR_MAX_SIDE = 16384;

/** Cheap structural screen for stored SVG markup; full sanitising happens on upload. */
const UNSAFE_SVG =
  /<\s*(script|foreignobject|iframe|object|embed)\b|<[^>]*\son[a-z]+\s*=|<[^>]*javascript:|<!entity/i;

/**
 * Normalise a Collection. The id is kept when well-formed, regenerated otherwise.
 * @returns {object} Collection
 */
export function normalizeCollection(input, ctx, now) {
  const read = (key) => readOwn(input, key);
  const projectIds = [];
  const seen = new Set();
  for (const id of boundedEntries(read('projectIds'), CAPS.collectionLooks * 4)) {
    if (isIdWithPrefix(id, 'prj') && !seen.has(id)) {
      seen.add(id);
      projectIds.push(id);
    }
    if (projectIds.length === CAPS.collectionLooks) break;
  }
  const cover = read('coverProjectId');
  const season = read('season');
  const createdAt = readIsoDate(read('createdAt'), now);
  return {
    id: ctx.claimId(read('id'), 'col', 'collection.id'),
    name: readText(read('name'), CAPS.projectNameLength) || DEFAULT_COLLECTION_NAME,
    description: readMultiline(read('description'), CAPS.descriptionLength),
    season: readEnum(season, SEASON_IDS, null),
    projectIds,
    coverProjectId: typeof cover === 'string' && seen.has(cover) ? cover : null,
    createdAt,
    updatedAt: readIsoDate(read('updatedAt'), createdAt),
  };
}

/** Distinct, normalised hex colours (vector recolour keys). */
export function normalizeColorList(input, cap = MAX_ASSET_COLORS) {
  const colors = [];
  for (const entry of boundedEntries(input, cap * 8)) {
    const color = normalizeHexColor(entry);
    if (color && !colors.includes(color)) colors.push(color);
    if (colors.length === cap) break;
  }
  return colors;
}

/**
 * Normalise an Asset or explain why it must be rejected.
 * Content problems (unsafe data URL, unsafe or oversized SVG, mismatched kind)
 * reject the whole asset: a repaired image would be a different image.
 * @param {unknown} input
 * @param {{ sanitizeSvg?: (markup: string) => { svg: string, colors?: string[] } }} options
 * @returns {{ asset: object|null, reason: string|null }}
 */
export function normalizeAsset(input, { sanitizeSvg, now }) {
  if (!isPlainObject(input)) return { asset: null, reason: 'not an object' };
  const read = (key) => readOwn(input, key);
  const id = read('id');
  if (!isIdWithPrefix(id, 'ast')) return { asset: null, reason: 'invalid id' };
  const mime = read('mime');
  const kind =
    typeof mime === 'string' && Object.hasOwn(UPLOAD_TYPES, mime) ? UPLOAD_TYPES[mime] : null;
  if (!kind || read('kind') !== kind)
    return { asset: null, reason: 'unsupported or mismatched type' };
  const maxSide = kind === 'raster' ? CAPS.storedRasterMaxSide : VECTOR_MAX_SIDE;
  const width = readNumber(read('width'), NaN);
  const height = readNumber(read('height'), NaN);
  if (!(width > 0 && height > 0)) return { asset: null, reason: 'invalid dimensions' };
  if (kind === 'raster' && (width > maxSide || height > maxSide))
    return { asset: null, reason: 'oversized raster' };
  const base = {
    id,
    name: readText(read('name'), NAME_LENGTH) || DEFAULT_ASSET_NAME,
    kind,
    mime,
    width: Math.min(width, maxSide),
    height: Math.min(height, maxSide),
    createdAt: readIsoDate(read('createdAt'), now),
  };
  if (kind === 'raster') {
    const dataUrl = read('dataUrl');
    if (!isSafeImageDataUrl(dataUrl)) return { asset: null, reason: 'unsafe image data' };
    return { asset: { ...base, dataUrl }, reason: null };
  }
  const svg = read('svg');
  if (
    typeof svg !== 'string' ||
    svg.length > CAPS.uploadBytes ||
    !/^<svg[\s>]/.test(svg) ||
    UNSAFE_SVG.test(svg)
  ) {
    return { asset: null, reason: 'unsafe vector markup' };
  }
  if (!sanitizeSvg)
    return { asset: { ...base, svg, colors: normalizeColorList(read('colors')) }, reason: null };
  const clean = sanitizeSvg(svg);
  return {
    asset: { ...base, svg: clean.svg, colors: normalizeColorList(clean.colors ?? read('colors')) },
    reason: null,
  };
}

/**
 * Normalise a SavedMotif ({ id, name, source, colors, createdAt }); null when the source is unusable.
 * @returns {object|null}
 */
export function normalizeSavedMotif(input, ctx, now) {
  if (!isPlainObject(input)) return null;
  const read = (key) => readOwn(input, key);
  const source = normalizeSource(read('source'), ctx);
  if (!source) return null;
  return {
    id: ctx.claimId(read('id'), 'sav', 'savedMotif.id'),
    name: readText(read('name'), NAME_LENGTH) || 'Saved motif',
    source,
    colors: normalizeSlotColors(read('colors')),
    createdAt: readIsoDate(read('createdAt'), now),
  };
}
