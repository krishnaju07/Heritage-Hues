/*
 * The model's only window onto the built-in catalogue (garments, motifs,
 * presets, textures). Every lookup is guarded: ids must be well-formed and the
 * returned definition must carry the same id, so a hostile id such as
 * 'constructor' can never resolve to something from Object.prototype.
 */
import { getGarment } from '@/assets/garments';
import { getMotif } from '@/assets/motifs';
import { getPrintPreset } from '@/assets/prints';
import { getBorderPreset } from '@/assets/borders';
import { getTexture } from '@/assets/textures';
import { isCatalogId, isPlainObject } from './internal/fields.js';

function guardedLookup(lookup, id) {
  if (!isCatalogId(id)) return null;
  const found = lookup(id);
  return isPlainObject(found) && found.id === id ? found : null;
}

/** @param {unknown} id @returns {object|null} GarmentDef (§5) */
export const lookupGarment = (id) => guardedLookup(getGarment, id);

/** @param {unknown} id @returns {object|null} MotifDef (§6) */
export const lookupMotif = (id) => guardedLookup(getMotif, id);

/** @param {unknown} id @returns {object|null} print preset (§7.2) */
export const lookupPrintPreset = (id) => guardedLookup(getPrintPreset, id);

/** @param {unknown} id @returns {object|null} border preset (§7.1) */
export const lookupBorderPreset = (id) => guardedLookup(getBorderPreset, id);

/** @param {unknown} id @returns {object|null} fabric texture (§7.3) */
export const lookupTexture = (id) => guardedLookup(getTexture, id);

/** Region ids of a garment, in display order. */
export function garmentRegionIds(garment) {
  return Array.isArray(garment?.regions) ? garment.regions.map((r) => r.id) : [];
}

/** Border slot ids of a garment, in display order. */
export function garmentBorderIds(garment) {
  return Array.isArray(garment?.borders) ? garment.borders.map((b) => b.id) : [];
}

/** True when `regionId` is one of the garment's regions. */
export function garmentHasRegion(garment, regionId) {
  return typeof regionId === 'string' && garmentRegionIds(garment).includes(regionId);
}

/** True when `slotId` is one of the garment's border slots. */
export function garmentHasBorder(garment, slotId) {
  return typeof slotId === 'string' && garmentBorderIds(garment).includes(slotId);
}
