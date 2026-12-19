import {
  CAPS,
  FABRIC_DEFAULT,
  LIMITS,
  REALISM_DEFAULT,
  SEASON_IDS,
  STAGE_BACKGROUNDS,
} from '@/constants';
import { lookupTexture } from '../catalog.js';
import { STAGE_DEFAULT } from '../defaults.js';
import {
  boundedEntries,
  normalizeHexColor,
  readBoolean,
  readEnum,
  readLimit,
  readMultiline,
  readNullableColor,
  readOwn,
} from '../internal/fields.js';

const STAGE_IDS = [...STAGE_BACKGROUNDS.map((s) => s.id), 'custom'];

/** Fresh LookMeta with empty fields. */
export function defaultLookMeta() {
  return { description: '', fabric: '', details: '', season: null, notes: '' };
}

/** Normalise LookMeta; `base` supplies fallbacks (defaults or current meta). */
export function normalizeLookMeta(input, base = defaultLookMeta()) {
  const read = (key) => readOwn(input, key);
  const season = read('season');
  return {
    description: readMultiline(read('description'), CAPS.descriptionLength, base.description),
    fabric: readMultiline(read('fabric'), CAPS.fieldLength, base.fabric),
    details: readMultiline(read('details'), CAPS.descriptionLength, base.details),
    season: season === null ? null : readEnum(season, SEASON_IDS, base.season),
    notes: readMultiline(read('notes'), CAPS.descriptionLength, base.notes),
  };
}

/** Normalise { textureId, intensity }; unknown textures fall back. */
export function normalizeFabric(input, base = FABRIC_DEFAULT) {
  const textureId = readOwn(input, 'textureId');
  return {
    textureId: lookupTexture(textureId) ? textureId : base.textureId,
    intensity: readLimit(readOwn(input, 'intensity'), LIMITS.textureIntensity, base.intensity),
  };
}

/** Normalise { folds, shadows, sheen } (each LIMITS.realism). */
export function normalizeRealism(input, base = REALISM_DEFAULT) {
  const read = (key) => readOwn(input, key);
  return {
    folds: readLimit(read('folds'), LIMITS.realism, base.folds),
    shadows: readLimit(read('shadows'), LIMITS.realism, base.shadows),
    sheen: readLimit(read('sheen'), LIMITS.realism, base.sheen),
  };
}

/**
 * Normalise the stage. A 'custom' background needs a colour; without one it
 * falls back to the default background.
 */
export function normalizeStage(input, base = STAGE_DEFAULT) {
  const background = readEnum(readOwn(input, 'background'), STAGE_IDS, base.background);
  const color = readNullableColor(readOwn(input, 'color'), base.color);
  const stage = { background, color, shadow: readBoolean(readOwn(input, 'shadow'), base.shadow) };
  if (stage.background === 'custom' && !stage.color) stage.background = STAGE_DEFAULT.background;
  return stage;
}

/** Palette swatches: valid hex only (normalised), capped at CAPS.paletteSize. */
export function normalizePalette(input, base = []) {
  if (!Array.isArray(input)) return base;
  const colors = [];
  for (const entry of boundedEntries(input, CAPS.paletteSize * 8)) {
    const color = normalizeHexColor(entry);
    if (color) colors.push(color);
    if (colors.length === CAPS.paletteSize) break;
  }
  return colors;
}
