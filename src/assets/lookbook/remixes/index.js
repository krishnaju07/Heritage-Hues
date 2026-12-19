/*
 * Remix designs: what the studio opens when a visitor remixes a look (one file per look).
 * Colours were sampled from the lookbook photographs and lifted to clean dye values; region
 * and slot ids follow docs/ARCHITECTURE.md §5.1, motif ids §6, presets §7. Every region and
 * border slot of the garment is specified, so garment defaults never leak into a remix.
 */
import { LOOK_01_REMIX } from './look01.js';
import { LOOK_02_REMIX } from './look02.js';
import { LOOK_03_REMIX } from './look03.js';
import { LOOK_04_REMIX } from './look04.js';
import { LOOK_05_REMIX } from './look05.js';
import { LOOK_06_REMIX } from './look06.js';
import { LOOK_07_REMIX } from './look07.js';
import { LOOK_08_REMIX } from './look08.js';
import { LOOK_09_REMIX } from './look09.js';
import { LOOK_10_REMIX } from './look10.js';

/** Remix designs keyed by two-digit look number. */
export const LOOK_REMIXES = {
  '01': LOOK_01_REMIX,
  '02': LOOK_02_REMIX,
  '03': LOOK_03_REMIX,
  '04': LOOK_04_REMIX,
  '05': LOOK_05_REMIX,
  '06': LOOK_06_REMIX,
  '07': LOOK_07_REMIX,
  '08': LOOK_08_REMIX,
  '09': LOOK_09_REMIX,
  10: LOOK_10_REMIX,
};

export { STUDIO_EXTRA_ENTRIES } from './studioExtras.js';
