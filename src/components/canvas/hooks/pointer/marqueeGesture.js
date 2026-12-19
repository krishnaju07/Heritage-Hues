/*
 * Presses that start off the motifs: a click selects the border band or
 * region under the point (or clears the selection); dragging past the
 * threshold draws a marquee that selects the motifs it touches (locked ones
 * excluded; shift/ctrl/⌘ adds). On touch the same drag pans instead, which
 * usePointerController handles.
 */
import { motifsInRect, rectFromPoints } from '../../lib/geometry.js';
import { hitToTarget } from '../../lib/hitTest.js';
import { selectionFromMarquee, selectedMotifIds } from '../../lib/selection.js';

/** @param {ReturnType<typeof import('./pointerTools.js').createPointerTools>} tools */
export function createMarqueeGesture({ opts, toGarment, hitAt, drawInteraction }) {
  /** @returns {{ type: 'press-empty'|'press-empty-touch', pointerId: number, pointerType: string, start: {x:number,y:number} }} */
  const press = (event, point) => ({
    type: event.pointerType === 'touch' ? 'press-empty-touch' : 'press-empty',
    pointerId: event.pointerId,
    pointerType: event.pointerType,
    start: point,
  });

  /** Pointer move during a mouse or pen press off the motifs. */
  const move = (gesture, point, pastThreshold) => {
    if (gesture.type === 'press-empty' && pastThreshold) {
      gesture.type = 'marquee';
      gesture.origin = toGarment(gesture.start);
    }
    if (gesture.type !== 'marquee') return;
    opts.current.marqueeRef.current = rectFromPoints(gesture.origin, toGarment(point));
    drawInteraction();
  };

  const clear = () => {
    opts.current.marqueeRef.current = null;
    drawInteraction();
  };

  const finish = (event) => {
    const ctx = opts.current.getContext();
    const rect = opts.current.marqueeRef.current;
    clear();
    if (!rect) return;
    const hitIds = motifsInRect(ctx.motifs, rect);
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const ids = selectionFromMarquee({ selectedIds: selectedMotifIds(ctx.selection), hitIds, instances: ctx.motifs, additive });
    opts.current.actions.select(ids.length ? { type: 'motifs', ids } : additive ? ctx.selection : { type: 'none' });
  };

  /** A click (no drag): select whatever is under the point. */
  const click = (point) => opts.current.actions.select(hitToTarget(hitAt(point)));

  return { press, move, clear, finish, click };
}
