import { useMemo, useRef } from 'react';

/** Horizontal travel (px) that counts as a swipe, and how much more horizontal than vertical. */
export const SWIPE_MIN_PX = 48;
const SWIPE_SLOPE = 1.5;

/**
 * Pointer handlers for the slideshow stage.
 * - Mouse over the plate itself holds the show ("hover"); anywhere else on this full-screen
 *   page it keeps playing, or it would never play at all.
 * - A finger or pen on the stage holds it ("touch") and a horizontal swipe moves it.
 *
 * @param {(action: object) => void} dispatch slideshow reducer dispatch
 */
export function useStagePointer(dispatch) {
  const hovering = useRef(false);
  const touch = useRef(null);

  return useMemo(() => {
    const setHover = (on) => {
      if (hovering.current === on) return;
      hovering.current = on;
      dispatch({ type: on ? 'hold' : 'release', reason: 'hover' });
    };
    const endTouch = () => {
      touch.current = null;
      dispatch({ type: 'release', reason: 'touch' });
    };

    return {
      onPointerMove(event) {
        if (event.pointerType === 'mouse') setHover(Boolean(event.target.closest?.('[data-plate="active"]')));
      },
      onPointerLeave(event) {
        if (event.pointerType === 'mouse') setHover(false);
      },
      onPointerDown(event) {
        if (event.pointerType === 'mouse') return;
        touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        dispatch({ type: 'hold', reason: 'touch' });
      },
      onPointerUp(event) {
        const start = touch.current;
        if (!start || start.id !== event.pointerId) return;
        endTouch();
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy) * SWIPE_SLOPE) {
          dispatch({ type: dx < 0 ? 'next' : 'previous' });
        }
      },
      onPointerCancel() {
        if (touch.current) endTouch();
      },
    };
  }, [dispatch]);
}
