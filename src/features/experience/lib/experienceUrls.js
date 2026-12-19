/*
 * URL contract of the visitor flow (docs/EXPERIENCE.md §0, §1, §4).
 *
 *   /create                          the question "Want to make something of your own?"
 *   /create?look=04 | ?print=<id>    the frame chooser, dressed in a look's print and colour
 *                                    story, or one print (the lookbook's "Make it yours") …
 *   /studio/new?garment=<frame id>&look=04&print=<id>   … carried into the frame studio
 *   ?step=ask | choose | show        any step explicitly (show = the slideshow, where
 *                                    "Keep looking" goes); omitted when it is the entry step
 *
 * Anything that is not a known step, look or print is dropped, so no route sees junk.
 */
import { normalizeLookNumber } from '@/assets/lookbook';
import { getPrintPreset } from '@/assets/prints';
import { STEPS } from './slideshowState.js';

/** Route of the visitor flow. */
export const EXPERIENCE_PATH = '/create';
/** The editorial Home is the lookbook story (docs/EXPERIENCE.md §0). */
export const LOOKBOOK_PATH = '/';

export const STEP_PARAM = 'step';
export const LOOK_PARAM = 'look';
export const PRINT_PARAM = 'print';

const URL_STEPS = new Set([STEPS.show, STEPS.ask, STEPS.choose]);

/**
 * Where the flow opens without ?step=: the chooser when the visitor brought a look or a print
 * (they already said yes in the lookbook), else the question.
 * @param {{ lookNumber?: string|null, printId?: string|null }} dressing  validated ids
 */
export function entryStep({ lookNumber, printId } = {}) {
  return lookNumber || printId ? STEPS.choose : STEPS.ask;
}

/** A print preset id the library knows, or null. */
export function cleanPrintId(value) {
  return typeof value === 'string' && getPrintPreset(value) ? value : null;
}

/** A sample look number as two digits ('4' → '04'), or null. */
export function cleanLookNumber(value) {
  return normalizeLookNumber(value);
}

/**
 * @param {URLSearchParams} params
 * @returns {{ step: string, entry: string, lookNumber: string|null, printId: string|null }}
 *   step = the asked-for step, else the entry step
 */
export function readExperienceParams(params) {
  const raw = params?.get(STEP_PARAM) ?? null;
  const lookNumber = cleanLookNumber(params?.get(LOOK_PARAM) ?? null);
  const printId = cleanPrintId(params?.get(PRINT_PARAM) ?? null);
  const entry = entryStep({ lookNumber, printId });
  return { step: URL_STEPS.has(raw) ? raw : entry, entry, lookNumber, printId };
}

function withDressing(params, { lookNumber, printId } = {}) {
  const look = cleanLookNumber(lookNumber);
  const print = cleanPrintId(printId);
  if (look) params.set(LOOK_PARAM, look);
  if (print) params.set(PRINT_PARAM, print);
  return params;
}

const FRAME_ID = /^frame-[a-z0-9-]{1,40}$/;

/**
 * The frame studio for one frame: `/studio/new?garment=frame-bookmark&look=04&print=archive-08`.
 * @param {string} frameId
 * @param {{ lookNumber?: string|null, printId?: string|null }} [dressing]
 */
export function buildFrameStudioUrl(frameId, dressing) {
  if (typeof frameId !== 'string' || !FRAME_ID.test(frameId)) return '/studio/new';
  return `/studio/new?${withDressing(new URLSearchParams({ garment: frameId }), dressing)}`;
}

/**
 * A link into the visitor flow: "Start creating" → `/create`, "Make it yours" on a look →
 * `/create?look=04` (the chooser). The step is written only when it is not the entry step.
 * @param {{ step?: 'ask'|'choose'|'show', lookNumber?: string|null, printId?: string|null }} [options]
 */
export function buildCreateUrl({ step, lookNumber, printId } = {}) {
  const params = new URLSearchParams();
  const dressing = { lookNumber: cleanLookNumber(lookNumber), printId: cleanPrintId(printId) };
  if (URL_STEPS.has(step) && step !== entryStep(dressing)) params.set(STEP_PARAM, step);
  const query = withDressing(params, dressing).toString();
  return query ? `${EXPERIENCE_PATH}?${query}` : EXPERIENCE_PATH;
}

/** Straight to the frame chooser: `/create?step=choose`, `/create?print=archive-04`. */
export function buildFrameChooserUrl(dressing = {}) {
  return buildCreateUrl({ ...dressing, step: STEPS.choose });
}
