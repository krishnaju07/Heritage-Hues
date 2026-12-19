import { useCallback } from 'react';

const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

/**
 * Arrow-key movement between the toolbar's controls (WAI-ARIA toolbar
 * pattern): Left / Right move, Home / End jump. Tab still moves in and out.
 * @param {{ current: HTMLElement | null }} toolbarRef
 * @returns {(event: KeyboardEvent) => void} onKeyDown handler for the toolbar element
 */
export function useToolbarKeyboard(toolbarRef) {
  return useCallback(
    (event) => {
      const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
      if (!keys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      const root = toolbarRef.current;
      if (!root) return;
      const items = [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      const index = items.indexOf(document.activeElement);
      if (index === -1) return;
      event.preventDefault();
      let next = index;
      if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length;
      if (event.key === 'ArrowRight') next = (index + 1) % items.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = items.length - 1;
      items[next]?.focus();
    },
    [toolbarRef],
  );
}
