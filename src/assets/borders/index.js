/*
 * Border presets (docs/ARCHITECTURE.md §7.1): { id, name, family, description, style } where style
 * is a complete BorderStyle without `visible`. Layer ids are stable ("lyr_<preset>-<n>"); applying a
 * preset may re-issue them. Pure data.
 */
import { deepFreeze } from '../motifs/_build/motif.js';
import { AJRAKH_BORDERS } from './ajrakh.js';
import { CLASSIC_BORDERS } from './classic.js';
import { KALAMKARI_BORDERS } from './kalamkari.js';

/**
 * @typedef {object} BorderPreset
 * @property {string} id
 * @property {string} name
 * @property {'ajrakh'|'kalamkari'|'classic'} family
 * @property {string} description
 * @property {object} style   Omit<BorderStyle, 'visible'>
 */

/** All border presets in display order (Ajrakh, Kalamkari, classic). @type {ReadonlyArray<BorderPreset>} */
export const BORDER_PRESETS = deepFreeze([...AJRAKH_BORDERS, ...KALAMKARI_BORDERS, ...CLASSIC_BORDERS]);

export const BORDER_PRESET_IDS = Object.freeze(BORDER_PRESETS.map((p) => p.id));

const BY_ID = new Map(BORDER_PRESETS.map((p) => [p.id, p]));

/** @param {string} id  @returns {BorderPreset | null} */
export function getBorderPreset(id) {
  return (typeof id === 'string' && BY_ID.get(id)) || null;
}

/** Presets of one family in display order. */
export function borderPresetsByFamily(family) {
  return BORDER_PRESETS.filter((p) => p.family === family);
}
