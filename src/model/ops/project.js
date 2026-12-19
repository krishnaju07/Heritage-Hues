/*
 * Project-level operations: name, collection, look details, fabric, realism,
 * stage, palette, garment switch and full reset. Pure and immutable.
 */
import { CAPS, REALISM_DEFAULT } from '@/constants';
import { lookupGarment } from '../catalog.js';
import { createDefaultBorders, createDefaultRegions, defaultProjectName } from '../factories.js';
import { isIdWithPrefix, isPlainObject, normalizeHexColor, readText } from '../internal/fields.js';
import {
  normalizeFabric,
  normalizeLookMeta,
  normalizePalette,
  normalizeRealism,
  normalizeStage,
} from '../normalize/project.js';
import { isDeepEqual } from '../internal/equal.js';
import { garmentOf, IGNORE_IDS, setField } from './shared.js';

/** Rename the project (sanitised; an empty name is ignored). */
export function renameProject(project, name) {
  const clean = readText(name, CAPS.projectNameLength);
  return clean ? setField(project, 'name', clean) : project;
}

/** Move the project into a collection ('col_…') or out of every collection (null). */
export function setProjectCollection(project, collectionId) {
  if (collectionId !== null && !isIdWithPrefix(collectionId, 'col')) return project;
  return setField(project, 'collectionId', collectionId);
}

/** Patch look details: description, fabric, details, season (SEASON_IDS or null), notes. */
export function updateLook(project, patch) {
  if (!isPlainObject(patch)) return project;
  return setField(project, 'look', normalizeLookMeta({ ...project.look, ...patch }, project.look));
}

/** Patch fabric: textureId (§7.3) and intensity. */
export function updateFabric(project, patch) {
  if (!isPlainObject(patch)) return project;
  return setField(
    project,
    'fabric',
    normalizeFabric({ ...project.fabric, ...patch }, project.fabric),
  );
}

/** Patch realism: folds, shadows, sheen (0…1 each). */
export function updateRealism(project, patch) {
  if (!isPlainObject(patch)) return project;
  return setField(
    project,
    'realism',
    normalizeRealism({ ...project.realism, ...patch }, project.realism),
  );
}

/** Patch the stage: background (STAGE_BACKGROUNDS id or 'custom'), color, shadow. */
export function updateStage(project, patch) {
  if (!isPlainObject(patch)) return project;
  return setField(project, 'stage', normalizeStage({ ...project.stage, ...patch }, project.stage));
}

/** Replace the colour story (valid hex only, capped at CAPS.paletteSize). */
export function setPalette(project, colors) {
  if (!Array.isArray(colors)) return project;
  return setField(project, 'palette', normalizePalette(colors));
}

/** Append a swatch (no-op when invalid or the palette is full). */
export function addPaletteColor(project, color) {
  const hex = normalizeHexColor(color);
  if (!hex || project.palette.length >= CAPS.paletteSize) return project;
  return setField(project, 'palette', [...project.palette, hex]);
}

/** Replace the swatch at `index`. */
export function updatePaletteColor(project, index, color) {
  const hex = normalizeHexColor(color);
  if (!hex || !Number.isInteger(index) || index < 0 || index >= project.palette.length)
    return project;
  const palette = project.palette.slice();
  palette[index] = hex;
  return setField(project, 'palette', palette);
}

/** Remove the swatch at `index`. */
export function removePaletteColor(project, index) {
  if (!Number.isInteger(index) || index < 0 || index >= project.palette.length) return project;
  return setField(
    project,
    'palette',
    project.palette.filter((_, i) => i !== index),
  );
}

/** Keep the styles whose ids exist in both garments; defaults for the rest. */
function carryOver(current, defaults) {
  const next = {};
  for (const [id, style] of Object.entries(defaults))
    next[id] = Object.hasOwn(current, id) ? current[id] : style;
  return next;
}

/**
 * Switch garment. Regions and border slots that exist in both garments keep
 * their styles; the others start from the new garment's defaults. Placed
 * motifs stay; a clip to a region the new garment lacks becomes 'garment'.
 * An untouched default name follows the garment ("Untitled kurta" → "Untitled shirt").
 */
export function changeGarment(project, garmentId) {
  const garment = lookupGarment(garmentId);
  if (!garment || garmentId === project.garmentId) return project;
  const regions = carryOver(project.regions, createDefaultRegions(garment));
  const fixClip = (m) =>
    m.clip === 'garment' || m.clip === 'none' || Object.hasOwn(regions, m.clip)
      ? m
      : { ...m, clip: 'garment' };
  const previous = garmentOf(project);
  return {
    ...project,
    garmentId,
    name:
      project.name === defaultProjectName(previous) ? defaultProjectName(garment) : project.name,
    regions,
    borders: carryOver(project.borders, createDefaultBorders(garment)),
    motifs: { front: project.motifs.front.map(fixClip), back: project.motifs.back.map(fixClip) },
  };
}

/**
 * Start over: regions, borders, palette, fabric and realism return to the
 * garment's default design and placed motifs are removed. Name, look details,
 * collection and stage are kept.
 */
export function resetDesign(project) {
  const garment = garmentOf(project);
  if (!garment) return project;
  const next = {
    ...project,
    palette: normalizePalette(garment.defaults?.palette),
    regions: createDefaultRegions(garment),
    borders: createDefaultBorders(garment),
    motifs: { front: [], back: [] },
    fabric: normalizeFabric(garment.defaults?.fabric),
    realism: { ...REALISM_DEFAULT },
  };
  return isDeepEqual(next, project, IGNORE_IDS) ? project : next;
}
