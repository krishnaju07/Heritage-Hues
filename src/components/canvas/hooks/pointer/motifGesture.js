/*
 * Placed motifs under the pointer: a press selects (shift/ctrl/⌘ adds),
 * moving past the drag threshold moves every selected motif imperatively with
 * alignment guides and grid snapping (Shift locks the axis, ⌘/Ctrl suspends
 * snapping), and the move is committed once on release. Double-click isolates
 * one member of a group.
 */
import { applyDragDelta, computeDragDelta, createMotifDrag, restoreDrag } from '../../lib/motifDrag.js';
import { selectionOnMotifPress, selectionOnMotifRelease, selectedMotifIds } from '../../lib/selection.js';

/**
 * @param {ReturnType<typeof import('./pointerTools.js').createPointerTools>} tools
 * @param {{ clearHover: () => void }} callbacks
 */
export function createMotifGesture({ opts, stage, hitAt, drawInteraction }, { clearHover }) {
  /** Press on a motif: select it and return the press gesture. */
  const press = (event, point, hit) => {
    const ctx = opts.current.getContext();
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const result = selectionOnMotifPress({ selectedIds: selectedMotifIds(ctx.selection), hitId: hit.id, instances: ctx.motifs, additive });
    opts.current.actions.select({ type: 'motifs', ids: result.ids });
    return { type: 'press-motif', pointerId: event.pointerId, pointerType: event.pointerType, start: point, hit, ids: result.ids, release: result.release };
  };

  const begin = (gesture) => {
    const ctx = opts.current.getContext();
    const session = createMotifDrag({
      ids: gesture.ids,
      motifs: ctx.motifs,
      findNode: (id) => stage()?.findOne(`#${id}`),
      silhouetteBounds: ctx.silhouetteBounds,
      regionBounds: ctx.regionBounds,
    });
    if (!session) return false;
    gesture.type = 'drag-motifs';
    gesture.session = session;
    gesture.delta = { dx: 0, dy: 0 };
    clearHover();
    opts.current.setCursor('move');
    return true;
  };

  const update = (gesture, point, event) => {
    const ctx = opts.current.getContext();
    const result = computeDragDelta(gesture.session, {
      start: gesture.start,
      point,
      zoom: opts.current.viewport.get().zoom,
      shiftKey: event.shiftKey,
      bypassSnap: event.ctrlKey || event.metaKey,
      grid: ctx.grid,
      snapGuides: ctx.snapGuides,
    });
    gesture.delta = { dx: result.dx, dy: result.dy };
    applyDragDelta(gesture.session, gesture.delta);
    opts.current.guidesRef.current = result.guides;
    drawInteraction();
  };

  /** Pointer move during a press or drag; `pastThreshold`: the pointer has moved far enough to drag. */
  const move = (gesture, point, event, pastThreshold) => {
    if (gesture.type === 'drag-motifs') update(gesture, point, event);
    else if (pastThreshold && begin(gesture)) update(gesture, point, event);
  };

  /** Escape or pointer cancel mid-drag: put the nodes back. */
  const restore = (gesture) => {
    if (gesture.session) restoreDrag(gesture.session);
    opts.current.guidesRef.current = [];
    drawInteraction();
  };

  /** Release: settle the selection after a press, or commit the drag as one move. */
  const release = (gesture) => {
    if (gesture.type === 'press-motif') {
      const ctx = opts.current.getContext();
      const ids = selectionOnMotifRelease({ selectedIds: gesture.ids, hitId: gesture.hit.id, instances: ctx.motifs, release: gesture.release });
      opts.current.actions.select(ids.length ? { type: 'motifs', ids } : { type: 'none' });
      return;
    }
    const { dx, dy } = gesture.delta;
    opts.current.guidesRef.current = [];
    drawInteraction();
    if (dx || dy) opts.current.actions.moveMotifs(gesture.session.nodes.map((n) => n.id), dx, dy);
  };

  /** Double-click: select just the motif under the point (one member of a group). */
  const isolate = (point) => {
    const ctx = opts.current.getContext();
    if (ctx.mode !== 'edit' || ctx.tool === 'hand') return;
    const hit = hitAt(point, { motifsOnly: true });
    if (hit.type === 'motif') opts.current.actions.select({ type: 'motifs', ids: [hit.id] });
  };

  return { press, move, restore, release, isolate };
}
