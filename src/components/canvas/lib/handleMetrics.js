/*
 * Size of the Transformer handles for the pointer and for the selection's
 * on-screen size. Handles are small, quiet squares; their touch targets stay
 * about 44 px on coarse pointers. On a small selection (a phone at fit zoom, any
 * screen zoomed out) the squares shrink, the edge handles step aside and the
 * targets lean outward, so the middle of the motif still drags it.
 */

/** Per pointer: visual square (px), touch target (px), rotate handle distance from the box (px). */
export const HANDLE_SIZES = Object.freeze({
  fine: Object.freeze({ size: 9, target: 16, rotateOffset: 26 }),
  coarse: Object.freeze({ size: 12, target: 44, rotateOffset: 40 }),
});

const MIN_SIZE = 6;
/** A handle square is at most this share of the selection's short side. */
const SIZE_SHARE = 0.25;
/** Edge handles need room for three targets along their side. */
const EDGE_ROOM = 3;
/** Share of the selection's short side a target may reach inside it. */
const INNER_REACH = 0.2;

/** Outward direction of each Konva anchor in the box's own axes (the rotate handle sits outside already). */
const DIRECTIONS = Object.freeze({
  'top-left': [-1, -1],
  'top-center': [0, -1],
  'top-right': [1, -1],
  'middle-left': [-1, 0],
  'middle-right': [1, 0],
  'bottom-left': [-1, 1],
  'bottom-center': [0, 1],
  'bottom-right': [1, 1],
  rotater: [0, 0],
});

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * @param {{ coarse: boolean, width: number, height: number }} input  selection box in screen px
 * @returns {{ size: number, target: number, reach: number, rotateOffset: number,
 *             topBottomEdges: boolean, sideEdges: boolean }}
 *   size: visual square; target: touch target side; reach: how far a target may extend inside
 *   the box past its handle's centre; *Edges: whether the middle handles of those sides show
 */
export function handleMetrics({ coarse, width, height }) {
  const base = coarse ? HANDLE_SIZES.coarse : HANDLE_SIZES.fine;
  const w = Math.abs(Number(width) || 0);
  const h = Math.abs(Number(height) || 0);
  const shortSide = Math.min(w, h);
  const size = Math.round(clamp(shortSide * SIZE_SHARE, MIN_SIZE, base.size));
  return {
    size,
    target: base.target,
    reach: clamp(shortSide * INNER_REACH, size / 2, base.target / 2),
    rotateOffset: base.rotateOffset,
    topBottomEdges: w >= base.target * EDGE_ROOM,
    sideEdges: h >= base.target * EDGE_ROOM,
  };
}

/** Konva anchor name ('top-left', 'rotater', …) from its node name ('top-left _anchor'). */
export function anchorName(nodeName) {
  return String(nodeName ?? '').split(' ')[0];
}

/** Whether an anchor shows for these metrics (edge handles step aside on small boxes). */
export function anchorVisible(name, metrics) {
  if (name === 'top-center' || name === 'bottom-center') return metrics.topBottomEdges;
  if (name === 'middle-left' || name === 'middle-right') return metrics.sideEdges;
  return true;
}

/**
 * Touch target of an anchor relative to its centre: a target × target square,
 * pushed outward until it reaches no further than `reach` inside the box.
 * @param {string} name
 * @param {{ target: number, reach: number }} metrics
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function anchorHitRect(name, { target, reach }) {
  const [dx, dy] = DIRECTIONS[name] ?? [0, 0];
  const shift = Math.max(0, target / 2 - reach);
  return { x: dx * shift - target / 2, y: dy * shift - target / 2, width: target, height: target };
}
