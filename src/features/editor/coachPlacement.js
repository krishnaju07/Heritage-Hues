import { clamp } from '@/utils';

/**
 * @typedef {{ top: number, left: number, width: number, height: number }} Rect
 * @typedef {{ top: number, left: number, side: 'right'|'left'|'bottom'|'top'|'inside' }} Placement
 */

/** Gap between the target and the card, and the minimum distance to the viewport edge. */
export const COACH_GAP = 14;
export const COACH_EDGE = 12;

/**
 * Where to put a coach card next to its target. Small targets get the card on
 * the first side with room (right, left, below, above); a target covering
 * most of the viewport (the canvas) gets the card inside it, at its top-left.
 * The result is always clamped into the viewport.
 *
 * @param {Rect} target
 * @param {{ width: number, height: number }} card
 * @param {{ width: number, height: number }} viewport
 * @returns {Placement}
 */
export function placeCoachCard(target, card, viewport) {
  const fit = (top, left, side) => ({
    side,
    top: clamp(top, COACH_EDGE, Math.max(COACH_EDGE, viewport.height - card.height - COACH_EDGE)),
    left: clamp(left, COACH_EDGE, Math.max(COACH_EDGE, viewport.width - card.width - COACH_EDGE)),
  });
  const right = target.left + target.width;
  const bottom = target.top + target.height;
  const centreY = target.top + target.height / 2 - card.height / 2;
  const centreX = target.left + target.width / 2 - card.width / 2;

  if (target.width > viewport.width * 0.5 && target.height > viewport.height * 0.4) {
    // Big targets (the canvas) keep the garment in the middle clear: the card sits top-left.
    return fit(target.top + COACH_GAP * 2, target.left + COACH_GAP * 2, 'inside');
  }
  if (viewport.width - right >= card.width + COACH_GAP + COACH_EDGE)
    return fit(centreY, right + COACH_GAP, 'right');
  if (target.left >= card.width + COACH_GAP + COACH_EDGE)
    return fit(centreY, target.left - COACH_GAP - card.width, 'left');
  if (viewport.height - bottom >= card.height + COACH_GAP + COACH_EDGE)
    return fit(bottom + COACH_GAP, centreX, 'bottom');
  return fit(target.top - COACH_GAP - card.height, centreX, 'top');
}

/** First element carrying data-coach="<target>" that is actually laid out (visible). */
export function findCoachTarget(target, root = globalThis.document) {
  if (!root) return null;
  const nodes = root.querySelectorAll(`[data-coach="${target}"]`);
  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return node;
  }
  return null;
}
