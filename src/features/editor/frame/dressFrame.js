import { getSampleLook } from '@/assets/lookbook';
import { PALETTES } from '@/assets/palettes.js';
import { getPrintPreset } from '@/assets/prints';
import { recolourWithStory } from '@/components/inspector/lib/colorStory.js';
import { operations } from '@/model';

/** The region a keepsake's main print goes on. */
export const FRAME_FIELD = 'field';

/**
 * The colour story and main print a lookbook look brings to a keepsake.
 * @param {string|null|undefined} lookNumber  two digits ('04')
 * @returns {{ palette: object|null, printPresetId: string|null }}
 */
export function lookDressing(lookNumber) {
  const look = lookNumber ? getSampleLook(lookNumber) : null;
  if (!look) return { palette: null, printPresetId: null };
  return {
    palette: PALETTES.find((p) => p.source === `look-${look.number}`) ?? null,
    printPresetId: look.remix?.printPresetId ?? null,
  };
}

/**
 * Pure: dress a fresh keepsake frame from a /studio/new link. The look's colour
 * story recolours the frame first (field, window, borders), then the print (the
 * link's ?print, else the look's main print) goes on the field in its own
 * colours, so the look reads exactly as it does in the lookbook.
 *
 * @param {object} project  a new frame project
 * @param {{ lookNumber?: string, printPresetId?: string }} dressing
 * @returns {object} the dressed project (the same object when nothing applies)
 */
export function dressFrame(project, { lookNumber, printPresetId } = {}) {
  if (!project?.regions?.[FRAME_FIELD]) return project;
  const look = lookDressing(lookNumber);
  let next = project;
  if (look.palette) next = recolourWithStory(next, look.palette.colors, { motifs: true });
  const printId = printPresetId ?? look.printPresetId;
  if (printId && getPrintPreset(printId)) next = operations.applyPrintPreset(next, FRAME_FIELD, printId);
  return next;
}
