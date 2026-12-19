/*
 * Validation of untrusted documents (storage reads, URL params, imports,
 * lookbook remixes). Repairs what can be repaired, rejects what cannot, never
 * throws. Output objects are rebuilt from known keys only, so unknown and
 * prototype-polluting keys never survive.
 */
import { CAPS, SCHEMA_VERSION } from '@/constants';
import { reportError } from '@/utils';
import { garmentBorderIds, garmentRegionIds, lookupGarment } from './catalog.js';
import {
  createDefaultBorderStyle,
  createDefaultRegionStyle,
  defaultProjectName,
} from './factories.js';
import { createContext } from './internal/context.js';
import {
  boundedEntries,
  isHexColor,
  isIdWithPrefix,
  isPlainObject,
  normalizeHexColor,
  readIsoDate,
  readOwn,
  readText,
} from './internal/fields.js';
import { normalizeBorderStyle } from './normalize/border.js';
import { normalizeAsset, normalizeCollection, normalizeSavedMotif } from './normalize/library.js';
import { normalizeMotifInstance } from './normalize/motif.js';
import {
  normalizeFabric,
  normalizeLookMeta,
  normalizePalette,
  normalizeRealism,
  normalizeStage,
} from './normalize/project.js';
import { normalizeRegionStyle } from './normalize/region.js';

export { isHexColor, normalizeHexColor };

const reject = (issues, message) => {
  issues.push(message);
  return { ok: false, project: null, issues };
};

/** Region / border records keyed by the garment's ids; unknown keys are dropped. */
function normalizeKeyed(input, ids, ctx, path, normalize, createDefault) {
  const out = {};
  if (input !== undefined && !isPlainObject(input))
    ctx.report(path, 'not an object, defaults applied');
  for (const id of ids) {
    const entry = readOwn(input, id);
    if (entry === undefined) {
      ctx.report(`${path}.${id}`, 'missing, garment default applied');
      out[id] = createDefault(id);
    } else {
      out[id] = normalize(entry, ctx, { base: createDefault(id), path: `${path}.${id}` });
    }
  }
  if (isPlainObject(input)) {
    const unknown = Object.keys(input).filter((key) => !ids.includes(key));
    if (unknown.length) ctx.report(path, `${unknown.length} unknown key(s) dropped`);
  }
  return out;
}

function normalizeViewMotifs(input, ctx, path) {
  const cap = CAPS.motifsPerView;
  if (input !== undefined && !Array.isArray(input)) ctx.report(path, 'not a list, emptied');
  const entries = boundedEntries(input, cap * 4);
  if (Array.isArray(input) && input.length > entries.length)
    ctx.report(path, 'oversized list truncated');
  const motifs = [];
  for (let i = 0; i < entries.length && motifs.length < cap; i += 1) {
    const motif = normalizeMotifInstance(entries[i], ctx, { path: `${path}[${i}]` });
    if (motif) motifs.push(motif);
  }
  if (entries.length > cap && motifs.length === cap) ctx.report(path, `capped at ${cap} motifs`);
  return motifs;
}

/**
 * Validate and repair a Project.
 * Rejects: non-objects, unknown garments, documents from a newer schema.
 * Repairs: numbers clamped to LIMITS, CAPS enforced, unknown regions / slots /
 * sources dropped, colours normalised to #rrggbb, text sanitised, ids regenerated.
 * @param {unknown} input
 * @param {{ hasAsset?: (assetId: string) => boolean }} [options] when given, asset sources must exist
 * @returns {{ ok: boolean, project: object|null, issues: string[] }}
 */
export function validateProject(input, { hasAsset } = {}) {
  const issues = [];
  try {
    if (!isPlainObject(input)) return reject(issues, 'project: not an object');
    const version = readOwn(input, 'schemaVersion');
    if (typeof version === 'number' && version > SCHEMA_VERSION) {
      return reject(issues, `project: schema ${version} is newer than this app`);
    }
    if (version !== SCHEMA_VERSION)
      issues.push('project.schemaVersion: missing or invalid, set to current');
    const garmentId = readOwn(input, 'garmentId');
    const garment = lookupGarment(garmentId);
    if (!garment) return reject(issues, 'project.garmentId: unknown garment');

    const ctx = createContext({ garment, strict: true, hasAsset, issues });
    const now = new Date().toISOString();
    const read = (key) => readOwn(input, key);
    const name = readText(read('name'), CAPS.projectNameLength);
    if (!name) ctx.report('project.name', 'empty, default name applied');
    const collectionId = read('collectionId');
    const motifs = read('motifs');
    const createdAt = readIsoDate(read('createdAt'), now);
    const project = {
      schemaVersion: SCHEMA_VERSION,
      id: ctx.claimId(read('id'), 'prj', 'project.id'),
      name: name || defaultProjectName(garment),
      garmentId,
      collectionId: isIdWithPrefix(collectionId, 'col') ? collectionId : null,
      look: normalizeLookMeta(read('look')),
      palette: normalizePalette(read('palette')),
      regions: normalizeKeyed(
        read('regions'),
        garmentRegionIds(garment),
        ctx,
        'regions',
        normalizeRegionStyle,
        (id) => createDefaultRegionStyle(garment, id),
      ),
      borders: normalizeKeyed(
        read('borders'),
        garmentBorderIds(garment),
        ctx,
        'borders',
        normalizeBorderStyle,
        (id) => createDefaultBorderStyle(garment, id),
      ),
      motifs: {
        front: normalizeViewMotifs(readOwn(motifs, 'front'), ctx, 'motifs.front'),
        back: normalizeViewMotifs(readOwn(motifs, 'back'), ctx, 'motifs.back'),
      },
      fabric: normalizeFabric(read('fabric')),
      realism: normalizeRealism(read('realism')),
      stage: normalizeStage(read('stage')),
      createdAt,
      updatedAt: readIsoDate(read('updatedAt'), createdAt),
    };
    if (collectionId != null && !project.collectionId)
      ctx.report('project.collectionId', 'invalid id cleared');
    return { ok: true, project, issues };
  } catch (error) {
    // A defect in a normaliser must not take the app down while reading storage.
    reportError(error, 'validateProject');
    return reject(issues, 'project: could not be validated');
  }
}

/**
 * Validate and repair a Collection (ids, text, season, unique capped projectIds).
 * @param {unknown} input
 * @returns {{ ok: boolean, collection: object|null, issues: string[] }}
 */
export function validateCollection(input) {
  const issues = [];
  if (!isPlainObject(input))
    return { ok: false, collection: null, issues: ['collection: not an object'] };
  try {
    const ctx = createContext({ strict: true, issues });
    return {
      ok: true,
      collection: normalizeCollection(input, ctx, new Date().toISOString()),
      issues,
    };
  } catch (error) {
    reportError(error, 'validateCollection');
    return { ok: false, collection: null, issues: ['collection: could not be validated'] };
  }
}

/**
 * Validate an uploaded Asset. Raster data must pass isSafeImageDataUrl; vector
 * markup is screened and, when `sanitizeSvg` is given, sanitised again.
 * @param {unknown} input
 * @param {{ sanitizeSvg?: (markup: string) => { svg: string, colors?: string[] } }} [options]
 * @returns {{ ok: boolean, asset: object|null, issues: string[] }}
 */
export function validateAsset(input, { sanitizeSvg } = {}) {
  try {
    const { asset, reason } = normalizeAsset(input, { sanitizeSvg, now: new Date().toISOString() });
    return asset
      ? { ok: true, asset, issues: [] }
      : { ok: false, asset: null, issues: [`asset: ${reason}`] };
  } catch (error) {
    // sanitizeSvg throws AppError for markup it refuses: that is a rejection, not a crash.
    return {
      ok: false,
      asset: null,
      issues: [`asset: ${error?.code ?? 'could not be validated'}`],
    };
  }
}

/**
 * Validate a SavedMotif (personal library entry).
 * @param {unknown} input
 * @param {{ hasAsset?: (assetId: string) => boolean }} [options]
 * @returns {{ ok: boolean, savedMotif: object|null, issues: string[] }}
 */
export function validateSavedMotif(input, { hasAsset } = {}) {
  const issues = [];
  const ctx = createContext({ strict: true, hasAsset, issues });
  const savedMotif = normalizeSavedMotif(input, ctx, new Date().toISOString());
  return savedMotif
    ? { ok: true, savedMotif, issues }
    : { ok: false, savedMotif: null, issues: ['savedMotif: invalid'] };
}

/**
 * Lightweight ProjectMeta from an untrusted record, without validating the whole
 * design: { id, name, garmentId, collectionId, updatedAt, look: { season } }.
 * Null when the id or garment is unusable, or the record comes from a newer schema.
 * @param {unknown} input
 * @returns {object|null}
 */
export function validateProjectMeta(input) {
  if (!isPlainObject(input)) return null;
  const id = readOwn(input, 'id');
  const garment = lookupGarment(readOwn(input, 'garmentId'));
  if (!isIdWithPrefix(id, 'prj') || !garment) return null;
  const version = readOwn(input, 'schemaVersion');
  if (typeof version === 'number' && version > SCHEMA_VERSION) return null;
  const collectionId = readOwn(input, 'collectionId');
  const look = normalizeLookMeta(readOwn(input, 'look'));
  return {
    id,
    name: readText(readOwn(input, 'name'), CAPS.projectNameLength) || defaultProjectName(garment),
    garmentId: garment.id,
    collectionId: isIdWithPrefix(collectionId, 'col') ? collectionId : null,
    updatedAt: readIsoDate(readOwn(input, 'updatedAt'), new Date(0).toISOString()),
    look: { season: look.season },
  };
}

/** ProjectMeta of an already valid project. */
export function toProjectMeta(project) {
  return {
    id: project.id,
    name: project.name,
    garmentId: project.garmentId,
    collectionId: project.collectionId,
    updatedAt: project.updatedAt,
    look: { season: project.look.season },
  };
}
