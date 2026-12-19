/*
 * Document factories (ARCHITECTURE §9). Each returns a complete, valid,
 * plain-JSON object built from defaults plus an optional partial. Invalid
 * partial values fall back to defaults; nothing here mutates its input.
 */
import { CAPS, REALISM_DEFAULT, SCHEMA_VERSION } from '@/constants';
import { AppError, createId } from '@/utils';
import { garmentBorderIds, garmentRegionIds, lookupGarment } from './catalog.js';
import { STAGE_DEFAULT } from './defaults.js';
import { createContext } from './internal/context.js';
import { isIdWithPrefix, isPlainObject, readOwn, readText } from './internal/fields.js';
import {
  normalizeBorderLayer,
  normalizeBorderLine,
  normalizeBorderStyle,
} from './normalize/border.js';
import { normalizeCollection, normalizeSavedMotif } from './normalize/library.js';
import { normalizeMotifInstance } from './normalize/motif.js';
import {
  defaultLookMeta,
  normalizeFabric,
  normalizePalette,
  normalizeRealism,
  normalizeStage,
} from './normalize/project.js';
import { normalizePrintLayer, normalizeRegionStyle } from './normalize/region.js';

export { defaultLookMeta };

const asPartial = (partial) => (partial && typeof partial === 'object' ? partial : {});

/**
 * RegionStyle from defaults + partial (print layers get fresh ids when missing).
 * @param {object} [partial]
 * @returns {object} RegionStyle
 */
export function createRegionStyle(partial = {}) {
  return normalizeRegionStyle(asPartial(partial), createContext());
}

/**
 * PrintLayer from defaults + partial. A missing or unknown source becomes the default motif.
 * @param {object} [partial]
 * @returns {object} PrintLayer
 */
export function createPrintLayer(partial = {}) {
  return normalizePrintLayer(asPartial(partial), createContext());
}

/**
 * BorderStyle from defaults + partial.
 * @param {object} [partial]
 * @returns {object} BorderStyle
 */
export function createBorderStyle(partial = {}) {
  return normalizeBorderStyle(asPartial(partial), createContext());
}

/**
 * BorderLayer from defaults + partial.
 * @param {object} [partial]
 * @returns {object} BorderLayer
 */
export function createBorderLayer(partial = {}) {
  return normalizeBorderLayer(asPartial(partial), createContext());
}

/**
 * BorderLine ({ visible, width, color, inset }) from defaults + partial.
 * @param {object} [partial]
 */
export function createBorderLine(partial = {}) {
  return normalizeBorderLine(asPartial(partial));
}

/**
 * MotifInstance from defaults + partial. Pass `garment` so a region clip can be checked.
 * The name defaults to the library motif's name.
 * @param {object} [partial]
 * @param {{ garment?: object|null }} [options]
 * @returns {object} MotifInstance
 */
export function createMotifInstance(partial = {}, { garment = null } = {}) {
  return normalizeMotifInstance(asPartial(partial), createContext({ garment }));
}

/**
 * Collection ('col_…') from defaults + partial; timestamps default to now.
 * @param {object} [partial]
 * @returns {object} Collection
 */
export function createCollection(partial = {}) {
  return normalizeCollection(asPartial(partial), createContext(), new Date().toISOString());
}

/**
 * SavedMotif ('sav_…') for the personal library.
 * @param {{ name?: string, source: object, colors?: object }} entry
 * @throws {AppError} library/invalid-motif when the source is unknown
 */
export function createSavedMotif(entry) {
  const saved = normalizeSavedMotif(asPartial(entry), createContext(), new Date().toISOString());
  if (!saved)
    throw new AppError(
      'library/invalid-motif',
      'This motif can no longer be saved. Try another one.',
    );
  return saved;
}

// Strict: a default layer naming an unknown motif is dropped, never silently swapped for another motif.
const defaultsContext = (garment) => createContext({ garment, strict: true });

/**
 * A garment default is a template (it ships without layer ids, or with ids
 * shared by every project): its layers always get fresh ids, claimed in `ctx`
 * so they are unique across the document being built.
 */
function templateOf(record, listKey) {
  if (!isPlainObject(record)) return {};
  const layers = readOwn(record, listKey);
  if (!Array.isArray(layers)) return record;
  return {
    ...record,
    [listKey]: layers.map((layer) => (isPlainObject(layer) ? { ...layer, id: undefined } : layer)),
  };
}

/**
 * Garment default for one region: the "original" design (fresh layer ids).
 * Pass `ctx` to share id claims with the rest of a document.
 */
export function createDefaultRegionStyle(garment, regionId, ctx = defaultsContext(garment)) {
  return normalizeRegionStyle(
    templateOf(readOwn(garment?.defaults?.regions, regionId), 'prints'),
    ctx,
  );
}

/** Garment default for one border slot (fresh layer ids). */
export function createDefaultBorderStyle(garment, slotId, ctx = defaultsContext(garment)) {
  return normalizeBorderStyle(
    templateOf(readOwn(garment?.defaults?.borders, slotId), 'layers'),
    ctx,
  );
}

/** Every region of a garment at its default style, keyed by region id (display order). */
export function createDefaultRegions(garment, ctx = defaultsContext(garment)) {
  const regions = {};
  for (const id of garmentRegionIds(garment))
    regions[id] = createDefaultRegionStyle(garment, id, ctx);
  return regions;
}

/** Every border slot of a garment at its default style, keyed by slot id. */
export function createDefaultBorders(garment, ctx = defaultsContext(garment)) {
  const borders = {};
  for (const id of garmentBorderIds(garment))
    borders[id] = createDefaultBorderStyle(garment, id, ctx);
  return borders;
}

/**
 * Default regions and borders of a garment, with layer ids unique across both.
 * @returns {{ regions: object, borders: object }}
 */
export function createDefaultDesign(garment) {
  const ctx = defaultsContext(garment);
  return {
    regions: createDefaultRegions(garment, ctx),
    borders: createDefaultBorders(garment, ctx),
  };
}

/** Name used when none is given: "Untitled kurta". */
export function defaultProjectName(garment) {
  return garment?.name ? `Untitled ${garment.name.toLowerCase()}` : 'Untitled design';
}

/**
 * New project for a garment with the garment's default design applied.
 * @param {{ garmentId: string, name?: string, collectionId?: string|null }} options
 * @returns {object} Project
 * @throws {AppError} project/unknown-garment when the garment id is not in the catalogue
 */
export function createProject({ garmentId, name, collectionId = null } = {}) {
  const garment = lookupGarment(garmentId);
  if (!garment)
    throw new AppError(
      'project/unknown-garment',
      'That garment is not available. Pick another one.',
    );
  const now = new Date().toISOString();
  const { regions, borders } = createDefaultDesign(garment);
  return {
    schemaVersion: SCHEMA_VERSION,
    id: createId('prj'),
    name: readText(name, CAPS.projectNameLength) || defaultProjectName(garment),
    garmentId,
    collectionId: isIdWithPrefix(collectionId, 'col') ? collectionId : null,
    look: defaultLookMeta(),
    palette: normalizePalette(garment.defaults?.palette),
    regions,
    borders,
    motifs: { front: [], back: [] },
    fabric: normalizeFabric(garment.defaults?.fabric),
    // Garments may ship their own realism and stage (keepsake frames: no folds, light shadow).
    realism: normalizeRealism(garment.defaults?.realism, REALISM_DEFAULT),
    stage: normalizeStage(garment.defaults?.stage, STAGE_DEFAULT),
    createdAt: now,
    updatedAt: now,
  };
}
