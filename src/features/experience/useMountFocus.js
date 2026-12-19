import { useEffect } from 'react';

/**
 * Move focus to `ref` when the component mounts, if `enabled`. Each step of the visitor flow
 * mounts fresh, so this is where keyboard and screen-reader users land after a step change.
 * The first step of a page load is left alone: browsers start focus at the document.
 *
 * @param {import('react').RefObject<HTMLElement|null>} ref
 * @param {boolean} enabled
 */
export function useMountFocus(ref, enabled) {
  useEffect(() => {
    if (enabled) ref.current?.focus();
    // Mount only: a later change of `enabled` must not steal focus mid-step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
