/*
 * URL contract of the visitor flow (docs/EXPERIENCE.md §1, §4).
 *
 *   /                                     the slideshow
 *   /?step=frames                         straight to the frame chooser (lookbook links, refresh, Back)
 *   /?print=<print preset id>             the chosen print travels with the visitor …
 *   /studio/new?garment=<frame id>&print=<print preset id>   … into the frame studio
 *
 * Anything that is not a known id is dropped, so the studio route never sees junk.
 */
import { getPrintPreset } from '@/assets/prints';

/** Route of the editorial collection story (the former Home), linked from the slideshow. */
export const LOOKBOOK_PATH = '/lookbook';

export const STEP_PARAM = 'step';
export const FRAMES_STEP = 'frames';
export const PRINT_PARAM = 'print';

const FRAME_ID = /^frame-[a-z0-9-]{1,40}$/;

/** A print preset id the library knows, or null. */
export function cleanPrintId(value) {
  return typeof value === 'string' && getPrintPreset(value) ? value : null;
}

/**
 * @param {URLSearchParams} params
 * @returns {{ frames: boolean, printId: string|null }}
 */
export function readExperienceParams(params) {
  return {
    frames: params?.get(STEP_PARAM) === FRAMES_STEP,
    printId: cleanPrintId(params?.get(PRINT_PARAM) ?? null),
  };
}

/**
 * The frame studio for one frame: `/studio/new?garment=frame-bookmark&print=archive-04`.
 * @param {string} frameId
 * @param {{ printId?: string|null }} [options]
 */
export function buildFrameStudioUrl(frameId, { printId } = {}) {
  if (typeof frameId !== 'string' || !FRAME_ID.test(frameId)) return '/studio/new';
  const params = new URLSearchParams({ garment: frameId });
  const print = cleanPrintId(printId);
  if (print) params.set(PRINT_PARAM, print);
  return `/studio/new?${params}`;
}

/**
 * The frame chooser on the home route, optionally with a print preselected; for the
 * lookbook's "Make a keepsake with this print".
 * @param {{ printId?: string|null }} [options]
 */
export function buildFrameChooserUrl({ printId } = {}) {
  const params = new URLSearchParams({ [STEP_PARAM]: FRAMES_STEP });
  const print = cleanPrintId(printId);
  if (print) params.set(PRINT_PARAM, print);
  return `/?${params}`;
}
