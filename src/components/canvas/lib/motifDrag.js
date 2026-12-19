/*
 * A motif drag session: which nodes move, the bounds being snapped and the
 * snap targets, all captured when the drag starts. computeDragDelta is pure;
 * the apply/restore helpers move Konva nodes imperatively (no React render).
 */
import { motifBounds, unionBounds } from './geometry.js';
import { SNAP_THRESHOLD_PX, buildSnapTargets, snapMove } from './snapping.js';
import { ARTBOARD_BOUNDS } from './viewportMath.js';

/**
 * @param {{ ids: string[], motifs: object[], findNode: (id: string) => object|null|undefined,
 *           silhouetteBounds?: object|null, regionBounds?: object[] }} input
 * @returns {{ nodes: Array<{ id: string, node: object, x: number, y: number }>, bounds: object, targets: object } | null}
 *   null when nothing selected can move (all locked or hidden)
 */
export function createMotifDrag({ ids, motifs, findNode, silhouetteBounds = null, regionBounds = [] }) {
  const wanted = new Set(ids);
  const moving = motifs.filter((m) => wanted.has(m.id) && !m.locked && m.visible !== false);
  if (!moving.length) return null;
  const movingIds = new Set(moving.map((m) => m.id));
  const nodes = moving.map((m) => ({ id: m.id, node: findNode(m.id), x: m.x, y: m.y })).filter((n) => n.node);
  return {
    nodes,
    bounds: unionBounds(moving.map(motifBounds)),
    targets: buildSnapTargets({
      artboard: ARTBOARD_BOUNDS,
      garmentBounds: silhouetteBounds,
      regionBounds,
      motifBounds: motifs.filter((m) => !movingIds.has(m.id) && m.visible !== false).map(motifBounds),
    }),
  };
}

/**
 * Snapped move for the current pointer position.
 * @param {object} session createMotifDrag result
 * @param {{ start: {x:number,y:number}, point: {x:number,y:number}, zoom: number, shiftKey?: boolean,
 *           bypassSnap?: boolean, grid?: { snap: boolean, size: number }|null, snapGuides?: boolean }} input
 *   start/point in screen px; Shift locks to the dominant axis; bypassSnap (⌘/Ctrl held) skips snapping
 * @returns {{ dx: number, dy: number, guides: object[] }}
 */
export function computeDragDelta(session, { start, point, zoom, shiftKey = false, bypassSnap = false, grid = null, snapGuides = true }) {
  let dx = (point.x - start.x) / zoom;
  let dy = (point.y - start.y) / zoom;
  const lockX = shiftKey && Math.abs(dx) <= Math.abs(dy);
  const lockY = shiftKey && !lockX;
  if (lockX) dx = 0;
  if (lockY) dy = 0;
  if (bypassSnap) return { dx, dy, guides: [] };
  const snapped = snapMove({
    bounds: session.bounds,
    dx,
    dy,
    targets: session.targets,
    threshold: SNAP_THRESHOLD_PX / zoom,
    grid: grid?.snap ? grid : null,
    guides: snapGuides !== false,
  });
  return {
    dx: lockX ? 0 : snapped.dx,
    dy: lockY ? 0 : snapped.dy,
    guides: snapped.guides.filter((g) => !(lockX && g.orientation === 'vertical') && !(lockY && g.orientation === 'horizontal')),
  };
}

/** Move the session's nodes to their start position + delta. */
export function applyDragDelta(session, { dx, dy }) {
  for (const n of session.nodes) n.node.position({ x: n.x + dx, y: n.y + dy });
}

/** Put the session's nodes back where they started (cancelled drag). */
export function restoreDrag(session) {
  applyDragDelta(session, { dx: 0, dy: 0 });
}
