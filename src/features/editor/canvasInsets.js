import { clamp } from '@/utils';

/** Room kept under the garment for the floating canvas toolbar (matches the canvas default). */
export const TOOLBAR_CLEARANCE = 64;

/**
 * Fit insets for the design canvas while a tablet overlay panel covers one of
 * its sides. The breathing room follows the canvas's own default (5 % of the
 * short side, 16–48 px, plus the toolbar clearance) and the covered width is
 * added on that side, so "fit" keeps the garment clear of the panel.
 *
 * @param {{ width: number, height: number }} size  canvas size in CSS px
 * @param {{ left?: number, right?: number }} covered  overlay widths in CSS px
 * @returns {{ top: number, right: number, bottom: number, left: number } | undefined}
 *   undefined when nothing covers the canvas (the canvas then uses its default)
 */
export function overlayFitInsets(size, { left = 0, right = 0 } = {}) {
  const coverLeft = Number.isFinite(left) && left > 0 ? left : 0;
  const coverRight = Number.isFinite(right) && right > 0 ? right : 0;
  if (!coverLeft && !coverRight) return undefined;
  if (!(size?.width > 0 && size?.height > 0)) return undefined;
  const pad = clamp(Math.round(Math.min(size.width, size.height) * 0.05), 16, 48);
  return {
    top: pad,
    right: pad + coverRight,
    bottom: pad + TOOLBAR_CLEARANCE,
    left: pad + coverLeft,
  };
}
