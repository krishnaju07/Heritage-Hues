/*
 * Hover for mouse pointers: what is under the pointer (hit-tested once per
 * frame), written to the editor's hover state, and the idle cursor.
 */
import { hitToTarget, sameHit } from '../../lib/hitTest.js';

/**
 * @param {ReturnType<typeof import('./pointerTools.js').createPointerTools>} tools
 * @param {{ hoverRef: { current: object|null }, frameRef: { current: number } }} refs
 */
export function createHoverTracker({ opts, onArtwork, hitAt }, { hoverRef, frameRef }) {
  const set = (target) => {
    if (sameHit(hoverRef.current, target)) return;
    hoverRef.current = target;
    opts.current.actions.hover(target && target.type !== 'none' && target.type !== 'transformer' ? hitToTarget(target) : null);
  };

  const cursorForIdle = () => {
    const ctx = opts.current.getContext();
    if (ctx.mode !== 'edit' || ctx.tool === 'hand' || ctx.spaceHeld) return 'grab';
    return hoverRef.current?.type === 'motif' ? 'move' : 'default';
  };

  /** A pointer move with no gesture running. */
  const move = (event, point) => {
    if (event.pointerType !== 'mouse' || event.buttons) return;
    if (!onArtwork(event)) {
      set(null);
      return;
    }
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      const ctx = opts.current.getContext();
      if (ctx.mode !== 'edit') {
        set(null);
        return;
      }
      set(hitAt(point));
      opts.current.setCursor(cursorForIdle());
    });
  };

  const cancel = () => cancelAnimationFrame(frameRef.current);

  return { set, cursorForIdle, move, cancel };
}
