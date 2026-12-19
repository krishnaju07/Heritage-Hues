import { useEffect } from 'react';
import { OVERLAY_ATTRIBUTE, focusElement, getFocusableElements, isFocusLost } from './focus.js';
import { useLatest } from './useLatest.js';

/** Nested traps (a confirm dialog over a sheet): only the newest one acts. */
const trapStack = [];

/**
 * Focus sits in an overlay opened after this container (a submenu, a popover
 * opened from a dialog): it still belongs to this trap's subtree.
 */
function isInLaterOverlay(container, active) {
  const overlay = active instanceof Element ? active.closest(`[${OVERLAY_ATTRIBUTE}]`) : null;
  if (!overlay || overlay === container || overlay.contains(container)) return false;
  return Boolean(container.compareDocumentPosition(overlay) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/**
 * @typedef {'first' | 'container' | 'none' | { current: HTMLElement | null } | ((container: HTMLElement) => HTMLElement | null)} InitialFocus
 */

function resolveInitialTarget(container, initialFocus) {
  if (initialFocus === 'none') return null;
  if (initialFocus === 'container') return container;
  if (typeof initialFocus === 'function') return initialFocus(container) ?? container;
  if (initialFocus && typeof initialFocus === 'object') return initialFocus.current ?? container;
  const preferred = container.querySelector('[data-autofocus]');
  return preferred ?? getFocusableElements(container)[0] ?? container;
}

/**
 * Keep keyboard focus inside a container while enabled (dialogs, sheets,
 * popovers). Moves focus in on enable and gives it back on disable.
 *
 * @param {{ current: HTMLElement | null }} containerRef the container must be focusable as a fallback (tabIndex -1)
 * @param {object} [options]
 * @param {boolean} [options.enabled=true]
 * @param {InitialFocus} [options.initialFocus='first'] '[data-autofocus]' wins over the first tabbable element
 * @param {boolean | { current: HTMLElement | null }} [options.returnFocus=true] true = element focused before enabling
 * @param {boolean} [options.trapTab=true] cycle Tab / Shift+Tab inside the container
 * @param {boolean} [options.guardFocus=true] pull focus back if it escapes (except into other overlays)
 */
export function useFocusTrap(containerRef, options = {}) {
  const { enabled = true, trapTab = true, guardFocus = true } = options;
  const latestOptions = useLatest(options);

  useEffect(() => {
    const container = containerRef.current;
    if (!enabled || !container) return undefined;
    const previouslyFocused = document.activeElement;
    // Read at cleanup time on purpose: the latest returnFocus wins.
    const readOptions = () => latestOptions.current;
    const trap = { container };
    trapStack.push(trap);
    const isTop = () => trapStack[trapStack.length - 1] === trap;

    if (!container.contains(document.activeElement)) {
      const target = resolveInitialTarget(container, latestOptions.current.initialFocus ?? 'first');
      if (target) focusElement(target);
    }

    const onKeyDown = (event) => {
      if (event.key !== 'Tab' || !trapTab || !isTop() || event.defaultPrevented) return;
      const items = getFocusableElements(container);
      const active = document.activeElement;
      if (items.length === 0) {
        event.preventDefault();
        focusElement(container);
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (active === first || !container.contains(active))) {
        event.preventDefault();
        focusElement(last);
      } else if (!event.shiftKey && (active === last || !container.contains(active))) {
        event.preventDefault();
        focusElement(first);
      }
    };

    const onFocusIn = (event) => {
      if (!guardFocus || !isTop()) return;
      const target = event.target;
      if (!(target instanceof Element) || container.contains(target)) return;
      // Popovers, menus and listboxes opened from inside render in portals.
      if (target.closest(`[${OVERLAY_ATTRIBUTE}]`)) return;
      focusElement(getFocusableElements(container)[0] ?? container);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn);
      const index = trapStack.indexOf(trap);
      if (index >= 0) trapStack.splice(index, 1);

      const { returnFocus = true } = readOptions();
      if (!returnFocus) return;
      // Only give focus back if it is still ours (or lost); never steal it from
      // an element the person clicked outside.
      const active = document.activeElement;
      if (!container.contains(active) && !isInLaterOverlay(container, active) && !isFocusLost()) return;
      const target = typeof returnFocus === 'object' ? returnFocus.current : previouslyFocused;
      focusElement(target instanceof HTMLElement ? target : null);
    };
  }, [containerRef, enabled, trapTab, guardFocus, latestOptions]);
}
