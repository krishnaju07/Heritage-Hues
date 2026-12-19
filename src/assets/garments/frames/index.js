/*
 * Keepsake frames (docs/EXPERIENCE.md §2): GarmentDefs with kind 'frame', a
 * keepsakeFormatId and the frame rectangle `bounds`. Visitors customise these,
 * not garments. `@/assets/garments` re-exports FRAMES, FRAME_IDS and isFrame
 * and resolves frame ids through getGarment; GARMENTS stays garments only.
 */
import { a5Print } from './a5Print.js';
import { bookmark } from './bookmark.js';
import { magnet } from './magnet.js';
import { miniPrint } from './miniPrint.js';
import { postcard } from './postcard.js';
import { social } from './social.js';
import { wallpaper } from './wallpaper.js';

/** Display order of the frame chooser: paper keepsakes, then screens. */
export const FRAMES = Object.freeze([bookmark, miniPrint, postcard, magnet, a5Print, wallpaper, social]);

export const FRAME_IDS = Object.freeze(FRAMES.map((f) => f.id));

const BY_ID = new Map(FRAMES.map((f) => [f.id, f]));
const BY_FORMAT = new Map(FRAMES.map((f) => [f.keepsakeFormatId, f]));

/**
 * @param {unknown} id
 * @returns {object|null} frame GarmentDef
 */
export function getFrame(id) {
  return typeof id === 'string' ? (BY_ID.get(id) ?? null) : null;
}

/**
 * The frame made for a keepsake format.
 * @param {unknown} formatId  src/assets/keepsakes/formats.js id
 * @returns {object|null}
 */
export function getFrameForFormat(formatId) {
  return typeof formatId === 'string' ? (BY_FORMAT.get(formatId) ?? null) : null;
}

/**
 * True for a keepsake frame. Accepts a GarmentDef or a garment id.
 * @param {unknown} defOrId
 */
export function isFrame(defOrId) {
  const def = typeof defOrId === 'string' ? getFrame(defOrId) : defOrId;
  return Boolean(def && typeof def === 'object' && def.kind === 'frame');
}

export { FRAME_MARGIN, formatAspect, frameBounds } from './_build/frame.js';
export { FRAME_FABRIC, FRAME_REALISM, FRAME_STAGE } from './_build/defaults.js';
