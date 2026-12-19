import { useEffect } from 'react';

let lockCount = 0;
let savedStyle = null;

/**
 * Lock page scrolling (reference counted, so stacked dialogs unlock once the
 * last closes). Pads the body by the scrollbar width so content does not shift.
 * @returns {() => void} unlock (idempotent)
 */
export function lockScroll() {
  if (typeof document === 'undefined') return () => {};
  if (lockCount === 0) {
    const { body, documentElement } = document;
    const scrollbarWidth = window.innerWidth - documentElement.clientWidth;
    savedStyle = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      const current = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${current + scrollbarWidth}px`;
    }
  }
  lockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0 && savedStyle) {
      document.body.style.overflow = savedStyle.overflow;
      document.body.style.paddingRight = savedStyle.paddingRight;
      savedStyle = null;
    }
  };
}

/**
 * Lock page scroll while `enabled`.
 * @param {boolean} [enabled=true]
 */
export function useScrollLock(enabled = true) {
  useEffect(() => (enabled ? lockScroll() : undefined), [enabled]);
}
