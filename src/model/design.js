/*
 * Whole-design helpers: the garment's "original" design (compare mode) and
 * projects built from partial designs (lookbook remixes, imports).
 */
import { SEASON_IDS } from '@/constants';
import { AppError } from '@/utils';
import { lookupGarment } from './catalog.js';
import { createDefaultDesign, createProject } from './factories.js';
import { isPlainObject, readOwn, readText } from './internal/fields.js';
import { normalizeFabric, normalizePalette } from './normalize/project.js';
import { validateProject } from './validate.js';

const NO_MOTIFS = Object.freeze({ front: Object.freeze([]), back: Object.freeze([]) });
const originals = new Map();

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

/**
 * The project as the garment's default design: same id, name, view settings,
 * realism and stage, but default regions, borders, palette and fabric and no
 * placed motifs. Pieces are cached per garment and frozen (never mutate).
 * @param {object} project
 * @returns {object|null} Project, or null when the garment is unknown
 */
export function createOriginalProject(project) {
  const garment = lookupGarment(project?.garmentId);
  if (!garment) return null;
  let pieces = originals.get(garment.id);
  if (!pieces) {
    pieces = deepFreeze({
      palette: normalizePalette(garment.defaults?.palette),
      ...createDefaultDesign(garment),
      fabric: normalizeFabric(garment.defaults?.fabric),
    });
    originals.set(garment.id, pieces);
  }
  return { ...project, ...pieces, motifs: NO_MOTIFS };
}

/** Merge partial records keyed like `current` (unknown keys ignored). */
function mergeKeyed(current, partial, mergeOne) {
  if (!isPlainObject(partial)) return current;
  const next = {};
  for (const [id, style] of Object.entries(current)) {
    const patch = readOwn(partial, id);
    next[id] = isPlainObject(patch) ? mergeOne(style, patch) : style;
  }
  return next;
}

const mergeBorder = (style, patch) => {
  const lines = readOwn(patch, 'lines');
  return {
    ...style,
    ...patch,
    lines: {
      outer: {
        ...style.lines.outer,
        ...(isPlainObject(readOwn(lines, 'outer')) ? lines.outer : {}),
      },
      inner: {
        ...style.lines.inner,
        ...(isPlainObject(readOwn(lines, 'inner')) ? lines.inner : {}),
      },
    },
  };
};

const mergeObject = (current, patch) => (isPlainObject(patch) ? { ...current, ...patch } : current);

/**
 * Lay a partial design over a project and validate the result. A design may
 * carry regions / borders (partials merged over the current styles), motifs
 * ({ front?, back? } lists that replace), fabric, realism, stage and look
 * (shallow merges) and palette (replaces).
 * @param {object} project
 * @param {object} design
 * @returns {object} Project (the input project when the design is unusable)
 */
export function applyDesign(project, design) {
  if (!isPlainObject(design)) return project;
  const motifs = readOwn(design, 'motifs');
  const palette = readOwn(design, 'palette');
  const merged = {
    ...project,
    regions: mergeKeyed(project.regions, readOwn(design, 'regions'), (style, patch) => ({
      ...style,
      ...patch,
    })),
    borders: mergeKeyed(project.borders, readOwn(design, 'borders'), mergeBorder),
    motifs: {
      front: Array.isArray(readOwn(motifs, 'front')) ? motifs.front : project.motifs.front,
      back: Array.isArray(readOwn(motifs, 'back')) ? motifs.back : project.motifs.back,
    },
    palette: Array.isArray(palette) ? palette : project.palette,
    fabric: mergeObject(project.fabric, readOwn(design, 'fabric')),
    realism: mergeObject(project.realism, readOwn(design, 'realism')),
    stage: mergeObject(project.stage, readOwn(design, 'stage')),
    look: mergeObject(project.look, readOwn(design, 'look')),
  };
  const result = validateProject(merged);
  return result.ok ? result.project : project;
}

/**
 * New project for a garment with a partial design applied (validated).
 * @param {{ garmentId: string, name?: string, collectionId?: string|null, design?: object, look?: object }} options
 * @returns {object} Project
 * @throws {AppError} project/unknown-garment
 */
export function createProjectFromDesign({
  garmentId,
  name,
  collectionId = null,
  design = {},
  look,
} = {}) {
  const base = createProject({ garmentId, name, collectionId });
  return applyDesign(
    base,
    isPlainObject(look) ? { ...design, look: { ...readOwn(design, 'look'), ...look } } : design,
  );
}

const joinLines = (value, separator) =>
  Array.isArray(value)
    ? value.filter((v) => typeof v === 'string').join(separator)
    : readText(value, 2000);

const LOOK_FIELDS = ['description', 'fabric', 'details', 'season', 'notes'];
const isFilled = (key, value) =>
  key === 'season'
    ? SEASON_IDS.includes(value)
    : typeof value === 'string' && value.trim() !== '';

/**
 * LookMeta field by field: the value authored with the remix when it is filled
 * in, otherwise the one derived from the look. Studio extras carry no number,
 * fabric list or details, so their authored values must not be blanked by the
 * empty derived ones (and an empty authored field never hides a derived one).
 */
function mergeLookMeta(authored, derived) {
  const look = {};
  for (const key of LOOK_FIELDS) {
    const own = readOwn(authored, key);
    look[key] = isFilled(key, own) ? own : derived[key];
  }
  return look;
}

/**
 * Project that remixes a lookbook SampleLook or studio extra (§7.5): the
 * remix garment and design, plus look details. Each field of
 * `remix.design.look` (authored with the lookbook, incl. its credit line) wins
 * when filled in; otherwise it is derived from the look's description / fabric /
 * details / season, with a provenance note when the look has a number and title.
 * @param {object} sampleLook
 * @param {{ collectionId?: string|null }} [options]
 * @returns {object} Project
 * @throws {AppError} lookbook/invalid-look when the look carries no usable remix
 */
export function createProjectFromSampleLook(sampleLook, { collectionId = null } = {}) {
  const remix = readOwn(sampleLook, 'remix');
  if (!isPlainObject(remix) || !lookupGarment(readOwn(remix, 'garmentId'))) {
    throw new AppError('lookbook/invalid-look', 'This look cannot be remixed right now.');
  }
  const number = readText(readOwn(sampleLook, 'number'), 8);
  const title = readText(readOwn(sampleLook, 'title'), 80);
  const design = isPlainObject(readOwn(remix, 'design')) ? remix.design : {};
  const description = readOwn(sampleLook, 'description');
  const derived = {
    description: typeof description === 'string' ? description : '',
    fabric: joinLines(readOwn(sampleLook, 'fabric'), ' · '),
    details: joinLines(readOwn(sampleLook, 'details'), '\n'),
    season: readOwn(sampleLook, 'season') ?? null,
    notes: number && title ? `Remixed from Look ${number}, ${title}.` : '',
  };
  return createProjectFromDesign({
    garmentId: remix.garmentId,
    name: readText(readOwn(remix, 'name'), 80) || (title ? `${title} remix` : undefined),
    collectionId,
    design,
    look: mergeLookMeta(readOwn(design, 'look'), derived),
  });
}
