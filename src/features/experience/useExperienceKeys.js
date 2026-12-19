import { useEffect } from 'react';
import { getLayerCount, isTypingTarget, useLatest } from '@/hooks';
import { STEPS } from './lib/slideshowState.js';

/** Elements whose own Enter key must keep working (a focused button, a link …). */
const INTERACTIVE =
  'a[href], button, input, select, textarea, summary, [role="button"], [role="link"], [role="radio"], [contenteditable="true"]';

/**
 * Page keys of the visitor flow (docs/EXPERIENCE.md §1):
 * - slideshow: ← / → move it; Enter (not on a control) asks the question;
 * - question and frame chooser: Escape is one step back (chooser → question → slideshow),
 *   unless an overlay (tooltip, menu, dialog) is open and takes the key itself.
 *
 * @param {string} step
 * @param {(action: object) => void} dispatch
 * @param {boolean} enabled  false while the page is leaving through the doorframe
 */
export function useExperienceKeys(step, dispatch, enabled) {
  const stepRef = useLatest(step);

  useEffect(() => {
    if (!enabled) return undefined;
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (stepRef.current !== STEPS.show) {
        if (event.key === 'Escape' && getLayerCount() === 0) {
          event.preventDefault();
          dispatch({ type: 'back' });
        }
        return;
      }
      if (isTypingTarget(event.target)) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        dispatch({ type: event.key === 'ArrowRight' ? 'next' : 'previous' });
      } else if (event.key === 'Enter' && !event.repeat && !event.target?.closest?.(INTERACTIVE)) {
        event.preventDefault();
        dispatch({ type: 'ask' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, enabled, stepRef]);
}
