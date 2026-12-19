/*
 * Print presets (docs/ARCHITECTURE.md §7.2): { id, name, family, archiveNumber?, description, color,
 * prints, borderPresetId? } where prints are complete PrintLayers without `id`. Pure data.
 */
import { deepFreeze } from '../motifs/_build/motif.js';
import { ARCHIVE_PRESETS } from './archive.js';
import { CLASSIC_PRESETS, LOOK_PRESETS } from './collection.js';

/**
 * @typedef {object} PrintPreset
 * @property {string} id
 * @property {string} name
 * @property {'archive'|'look'|'ajrakh'|'kalamkari'|'paisley'|'floral'|'geometric'} family
 * @property {string} [archiveNumber]     '01' … '10' for the Print Archive recreations
 * @property {string} description
 * @property {string} color               region base colour (hex)
 * @property {object[]} prints            Omit<PrintLayer, 'id'>[], drawn in order
 * @property {string} [borderPresetId]    border preset that completes the design (archive 09, 10)
 */

/** All print presets: the Print Archive first, then look-inspired and classic prints. @type {ReadonlyArray<PrintPreset>} */
export const PRINT_PRESETS = deepFreeze([...ARCHIVE_PRESETS, ...LOOK_PRESETS, ...CLASSIC_PRESETS]);

export const PRINT_PRESET_IDS = Object.freeze(PRINT_PRESETS.map((p) => p.id));

/** The ten Print Archive recreations, in archive order. */
export const ARCHIVE_PRINT_PRESETS = Object.freeze(PRINT_PRESETS.filter((p) => p.family === 'archive'));

const BY_ID = new Map(PRINT_PRESETS.map((p) => [p.id, p]));

/** @param {string} id  @returns {PrintPreset | null} */
export function getPrintPreset(id) {
  return (typeof id === 'string' && BY_ID.get(id)) || null;
}

/** Archive preset by number ('01' … '10' or 1 … 10). */
export function getArchivePreset(number) {
  const key = String(number).padStart(2, '0');
  return getPrintPreset(`archive-${key}`);
}
