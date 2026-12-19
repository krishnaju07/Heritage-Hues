import { useCallback, useEffect, useRef } from 'react';

const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart'];
const RELEASE_EVENTS = ['pointerup', 'pointercancel'];

/**
 * Whether the person is leaving the page alone: no pointer, wheel, touch or
 * key input anywhere in the window for `quietMs`, and no pointer held down
 * (a press held still mid-drag is not rest).
 *
 * @returns {(quietMs: number) => boolean} stable for the component's lifetime
 */
export function useUserResting() {
  const lastInputRef = useRef(-Infinity); // no input yet counts as rest
  const heldRef = useRef(new Set());

  useEffect(() => {
    const held = heldRef.current;
    const onActivity = (event) => {
      lastInputRef.current = performance.now();
      if (event.type === 'pointerdown') held.add(event.pointerId);
    };
    const onRelease = (event) => {
      lastInputRef.current = performance.now();
      held.delete(event.pointerId);
    };
    const onBlur = () => held.clear();
    const options = { capture: true, passive: true };
    for (const type of ACTIVITY_EVENTS) window.addEventListener(type, onActivity, options);
    for (const type of RELEASE_EVENTS) window.addEventListener(type, onRelease, options);
    window.addEventListener('blur', onBlur);
    return () => {
      for (const type of ACTIVITY_EVENTS) window.removeEventListener(type, onActivity, options);
      for (const type of RELEASE_EVENTS) window.removeEventListener(type, onRelease, options);
      window.removeEventListener('blur', onBlur);
      held.clear();
    };
  }, []);

  return useCallback((quietMs) => heldRef.current.size === 0 && performance.now() - lastInputRef.current >= quietMs, []);
}
