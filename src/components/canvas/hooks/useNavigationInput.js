import { useEffect, useRef } from 'react';
import { isTypingTarget, useLatest } from '@/hooks';
import { wheelPanDelta, wheelZoomFactor } from '../lib/viewportMath.js';

/**
 * Wheel and Space navigation for the canvas container.
 * - ⌘/Ctrl + wheel (and trackpad pinch, which arrives as ctrl+wheel) zooms
 *   around the pointer; a plain wheel / two-finger scroll pans.
 * - Holding Space while the pointer is over the canvas (or it has focus)
 *   switches to the hand temporarily; `spaceRef.current` tells gestures.
 *
 * @param {{ container: HTMLElement|null, viewport: object, onSpaceChange?: (held: boolean) => void }} options
 * @returns {{ current: boolean }} spaceRef
 */
export function useNavigationInput({ container, viewport, onSpaceChange }) {
  const spaceRef = useRef(false);
  const pointerInsideRef = useRef(false);
  const opts = useLatest({ viewport, onSpaceChange });

  useEffect(() => {
    if (!container) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      const rect = container.getBoundingClientRect();
      const anchor = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      if (event.ctrlKey || event.metaKey) {
        opts.current.viewport.zoomBy(wheelZoomFactor(event.deltaY, event.deltaMode), anchor);
      } else {
        const d = wheelPanDelta(event);
        opts.current.viewport.panBy(d.x, d.y);
      }
    };
    const setSpace = (held) => {
      if (spaceRef.current === held) return;
      spaceRef.current = held;
      opts.current.onSpaceChange?.(held);
    };
    const onKeyDown = (event) => {
      if (event.code !== 'Space' || event.repeat || isTypingTarget(event.target)) {
        if (event.code === 'Space' && spaceRef.current && !isTypingTarget(event.target)) event.preventDefault();
        return;
      }
      const focused = container.contains(document.activeElement);
      if (!pointerInsideRef.current && !focused) return;
      // Space on a focused button elsewhere still presses that button.
      if (!focused && document.activeElement instanceof HTMLButtonElement) return;
      event.preventDefault();
      setSpace(true);
    };
    const onKeyUp = (event) => {
      if (event.code === 'Space') setSpace(false);
    };
    const onBlur = () => setSpace(false);
    const onEnter = () => {
      pointerInsideRef.current = true;
    };
    const onLeave = () => {
      pointerInsideRef.current = false;
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('pointerenter', onEnter);
    container.addEventListener('pointerleave', onLeave);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('pointerenter', onEnter);
      container.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [container, opts]);

  return spaceRef;
}
