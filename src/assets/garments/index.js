/*
 * Garment library (docs/ARCHITECTURE.md §5): ten illustrated technical flats on
 * the 1200 × 1500 artboard, each with front and back views and an original
 * design inspired by "Where Ajrakh Meets Kalamkari".
 *
 * Left / right follow the wearer, as on a tech pack: in the front view the
 * wearer's left sleeve is on the right of the screen, in the back view on the
 * left, so a region keeps its physical meaning in both views.
 *
 * A view may list several border entries with the same slot id (left and right
 * cuffs, both capes, each kali seam): every entry is a separate band painted
 * with that slot's one BorderStyle.
 *
 * Keepsake frames (docs/EXPERIENCE.md §2) live in ./frames: getGarment resolves
 * their ids too, but GARMENTS stays garments only so garment pickers never list
 * a frame. Use isFrame(def) to tell them apart.
 */
import { blazer } from './blazer.js';
import { blouse } from './blouse.js';
import { dupatta } from './dupatta.js';
import { jacket } from './jacket.js';
import { jumpsuit } from './jumpsuit.js';
import { kurta } from './kurta.js';
import { lehenga } from './lehenga.js';
import { maxiDress } from './maxiDress.js';
import { saree } from './saree.js';
import { shirt } from './shirt.js';
import { getFrame } from './frames/index.js';

/** Display order of the garment picker. */
export const GARMENTS = Object.freeze([
  saree,
  kurta,
  lehenga,
  blouse,
  maxiDress,
  jacket,
  blazer,
  shirt,
  dupatta,
  jumpsuit,
]);

export const GARMENT_IDS = Object.freeze(GARMENTS.map((g) => g.id));

const BY_ID = new Map(GARMENTS.map((g) => [g.id, g]));

/**
 * A garment or a keepsake frame by id.
 * @param {unknown} id
 * @returns {object|null} GarmentDef
 */
export function getGarment(id) {
  return typeof id === 'string' ? (BY_ID.get(id) ?? getFrame(id)) : null;
}

const resolve = (garmentOrId) =>
  typeof garmentOrId === 'string' ? getGarment(garmentOrId) : garmentOrId;

/**
 * Region metadata (id, label, group).
 * @param {string} garmentId
 * @param {string} regionId
 * @returns {{ id: string, label: string, group: string }|null}
 */
export function getRegionMeta(garmentId, regionId) {
  return getGarment(garmentId)?.regions.find((r) => r.id === regionId) ?? null;
}

/**
 * Border slot metadata (id, label).
 * @param {string} garmentId
 * @param {string} slotId
 * @returns {{ id: string, label: string }|null}
 */
export function getBorderMeta(garmentId, slotId) {
  return getGarment(garmentId)?.borders.find((b) => b.id === slotId) ?? null;
}

/**
 * The geometry of a region in one view, or null when the region is not visible there.
 * @param {object|string} garment GarmentDef or garment id
 * @param {'front'|'back'} viewId
 * @param {string} regionId
 * @returns {object|null} ViewRegion
 */
export function getViewRegion(garment, viewId, regionId) {
  return resolve(garment)?.views?.[viewId]?.regions.find((r) => r.id === regionId) ?? null;
}

/**
 * Every band of a border slot in one view (a slot can have several, e.g. both cuffs).
 * @param {object|string} garment GarmentDef or garment id
 * @param {'front'|'back'} viewId
 * @param {string} slotId
 * @returns {object[]} ViewBorder[]
 */
export function getViewBorders(garment, viewId, slotId) {
  return resolve(garment)?.views?.[viewId]?.borders.filter((b) => b.id === slotId) ?? [];
}

export { buildGarmentPreviewSvg, PREVIEW_TONES } from './preview.js';
export { FRAMES, FRAME_IDS, isFrame } from './frames/index.js';
