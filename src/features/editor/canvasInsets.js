import { clamp } from '@/utils';

/** Room kept under the garment for the floating canvas toolbar (matches the canvas default). */
export const TOOLBAR_CLEARANCE = 64;
/** Room kept above the garment for the floating preview bar (the toolbar is hidden then). */
export const PREVIEW_BAR_CLEARANCE = 64;

/**
 * Fit insets for the studio canvas when something floats over it:
 *  - a tablet overlay panel covering the left or right side, or a phone sheet
 *    covering the bottom: its size is added on that side, so "fit" keeps the
 *    garment clear of the panel;
 *  - preview mode: the toolbar is gone and the preview bar sits at the top,
 *    so the clearance moves from the bottom to the top.
 * The breathing room follows the canvas's own default (5 % of the short side,
 * 16–48 px).
 *
 * @param {{ width: number, height: number }} size  canvas size in CSS px
 * @param {{ left?: number, right?: number, bottom?: number, preview?: boolean }} [cover]
 *   CSS px covered on each side, and whether the studio is in preview mode
 * @returns {{ top: number, right: number, bottom: number, left: number } | undefined}
 *   undefined when nothing covers the canvas (the canvas then uses its default)
 */
export function studioFitInsets(size, { left = 0, right = 0, bottom = 0, preview = false } = {}) {
  const covered = (value) => (Number.isFinite(value) && value > 0 ? value : 0);
  const coverLeft = covered(left);
  const coverRight = covered(right);
  const coverBottom = covered(bottom);
  if (!preview && !coverLeft && !coverRight && !coverBottom) return undefined;
  if (!(size?.width > 0 && size?.height > 0)) return undefined;
  const pad = clamp(Math.round(Math.min(size.width, size.height) * 0.05), 16, 48);
  return {
    top: pad + (preview ? PREVIEW_BAR_CLEARANCE : 0),
    right: pad + coverRight,
    bottom: pad + (preview ? 0 : Math.max(TOOLBAR_CLEARANCE, coverBottom)),
    left: pad + coverLeft,
  };
}
