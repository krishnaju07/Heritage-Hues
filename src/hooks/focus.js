/** Elements reachable with Tab. */
export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',');

/** Attribute every overlay root carries (focus traps let focus move into later overlays). */
export const OVERLAY_ATTRIBUTE = 'data-hues-overlay';

function isHiddenFromTabOrder(element) {
  if (element.hidden || element.closest('[inert], [hidden]')) return true;
  if (element.getAttribute('tabindex') === '-1') return true;
  // Layout-free environments (jsdom) report no rects for everything: only skip
  // invisible elements when the engine actually lays things out.
  if (typeof element.checkVisibility === 'function') return !element.checkVisibility();
  return false;
}

/**
 * Tabbable descendants of a container, in DOM order.
 * @param {Element | null} container
 * @returns {HTMLElement[]}
 */
export function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) => !isHiddenFromTabOrder(element),
  );
}

/**
 * Focus an element without scrolling the page; returns whether focus landed.
 * @param {HTMLElement | null | undefined} element
 */
export function focusElement(element) {
  if (!element || typeof element.focus !== 'function' || !element.isConnected) return false;
  element.focus({ preventScroll: true });
  return element.ownerDocument.activeElement === element;
}

/** True when focus is on nothing meaningful (body or null). */
export function isFocusLost() {
  const active = typeof document !== 'undefined' ? document.activeElement : null;
  return !active || active === document.body;
}
