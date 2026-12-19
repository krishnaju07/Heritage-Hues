/*
 * Alignment guides and grid snapping for moving motifs. Targets are lines in
 * garment units: the garment centre line, region bounds and other motifs'
 * edges and centres. The threshold is 6 screen pixels, so callers pass
 * SNAP_THRESHOLD_PX / zoom.
 */
import { rectCenter, translateRect } from './geometry.js';

export const SNAP_THRESHOLD_PX = 6;

/**
 * @typedef {{ value: number, from: number, to: number, kind: 'center'|'region'|'motif' }} SnapLine
 *   vertical lines: x = value, spanning y from…to; horizontal lines: y = value, spanning x from…to
 * @typedef {{ vertical: SnapLine[], horizontal: SnapLine[] }} SnapTargets
 * @typedef {{ orientation: 'vertical'|'horizontal', value: number, from: number, to: number, kind: string }} Guide
 */

function edgeLines(rect, kind) {
  const c = rectCenter(rect);
  const yFrom = rect.y;
  const yTo = rect.y + rect.height;
  const xFrom = rect.x;
  const xTo = rect.x + rect.width;
  return {
    vertical: [rect.x, c.x, rect.x + rect.width].map((value) => ({ value, from: yFrom, to: yTo, kind })),
    horizontal: [rect.y, c.y, rect.y + rect.height].map((value) => ({ value, from: xFrom, to: xTo, kind })),
  };
}

/**
 * Collects snap lines.
 * @param {{ artboard: object, garmentBounds?: object|null, regionBounds?: object[], motifBounds?: object[] }} input
 * @returns {SnapTargets}
 */
export function buildSnapTargets({ artboard, garmentBounds = null, regionBounds = [], motifBounds = [] }) {
  const vertical = [];
  const horizontal = [];
  const centreSource = garmentBounds ?? artboard;
  vertical.push({ value: rectCenter(centreSource).x, from: artboard.y, to: artboard.y + artboard.height, kind: 'center' });
  for (const rect of regionBounds) {
    const lines = edgeLines(rect, 'region');
    vertical.push(...lines.vertical);
    horizontal.push(...lines.horizontal);
  }
  for (const rect of motifBounds) {
    const lines = edgeLines(rect, 'motif');
    vertical.push(...lines.vertical);
    horizontal.push(...lines.horizontal);
  }
  return { vertical, horizontal };
}

/** Snap a value to the nearest multiple of `size`. */
export function snapToGrid(value, size) {
  if (!(size > 0)) return value;
  return Math.round(value / size) * size;
}

function bestOffset(edges, lines, threshold) {
  let best = null;
  for (const line of lines) {
    for (const edge of edges) {
      const delta = line.value - edge;
      if (Math.abs(delta) <= threshold && (best === null || Math.abs(delta) < Math.abs(best) - 1e-9)) best = delta;
    }
  }
  return best;
}

function guidesAt(edges, lines, span, orientation) {
  const guides = [];
  const seen = new Set();
  for (const line of lines) {
    if (!edges.some((edge) => Math.abs(line.value - edge) < 0.5)) continue;
    const key = `${line.value.toFixed(1)}:${line.kind}`;
    if (seen.has(key)) continue;
    seen.add(key);
    guides.push({
      orientation,
      value: line.value,
      from: Math.min(line.from, span[0]),
      to: Math.max(line.to, span[1]),
      kind: line.kind,
    });
  }
  return guides;
}

/**
 * Adjusts a move so the moving bounds align with nearby guides, otherwise with
 * the grid (bounds centre on grid intersections).
 * @param {{ bounds: object, dx: number, dy: number, targets: SnapTargets|null, threshold: number,
 *           grid?: { snap: boolean, size: number } | null, guides?: boolean }} input
 * @returns {{ dx: number, dy: number, guides: Guide[] }}
 */
export function snapMove({ bounds, dx, dy, targets, threshold, grid = null, guides: useGuides = true }) {
  const moving = translateRect(bounds, dx, dy);
  const xEdges = [moving.x, moving.x + moving.width / 2, moving.x + moving.width];
  const yEdges = [moving.y, moving.y + moving.height / 2, moving.y + moving.height];
  const guideX = useGuides && targets ? bestOffset(xEdges, targets.vertical, threshold) : null;
  const guideY = useGuides && targets ? bestOffset(yEdges, targets.horizontal, threshold) : null;

  let outDx = dx;
  let outDy = dy;
  const gridOn = grid?.snap && grid.size > 0;
  if (guideX !== null) outDx += guideX;
  else if (gridOn) {
    const cx = moving.x + moving.width / 2;
    outDx += snapToGrid(cx, grid.size) - cx;
  }
  if (guideY !== null) outDy += guideY;
  else if (gridOn) {
    const cy = moving.y + moving.height / 2;
    outDy += snapToGrid(cy, grid.size) - cy;
  }

  const snapped = translateRect(bounds, outDx, outDy);
  const found = [];
  if (guideX !== null) {
    const edges = [snapped.x, snapped.x + snapped.width / 2, snapped.x + snapped.width];
    found.push(...guidesAt(edges, targets.vertical, [snapped.y, snapped.y + snapped.height], 'vertical'));
  }
  if (guideY !== null) {
    const edges = [snapped.y, snapped.y + snapped.height / 2, snapped.y + snapped.height];
    found.push(...guidesAt(edges, targets.horizontal, [snapped.x, snapped.x + snapped.width], 'horizontal'));
  }
  return { dx: outDx, dy: outDy, guides: found };
}

/**
 * Snaps a single point (e.g. a drop position) to the grid when snapping is on.
 * @param {{x:number,y:number}} point
 * @param {{ snap: boolean, size: number } | null} grid
 */
export function snapPointToGrid(point, grid) {
  if (!grid?.snap || !(grid.size > 0)) return point;
  return { x: snapToGrid(point.x, grid.size), y: snapToGrid(point.y, grid.size) };
}
