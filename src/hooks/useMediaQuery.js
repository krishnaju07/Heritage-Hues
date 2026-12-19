import { useCallback, useSyncExternalStore } from 'react';

const queryCache = new Map();

/** Cached MediaQueryList, or null where matchMedia is unavailable (tests, old engines). */
function getMediaQueryList(query) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  let list = queryCache.get(query);
  if (!list) {
    list = window.matchMedia(query);
    queryCache.set(query, list);
  }
  return list;
}

/**
 * Live result of a CSS media query.
 * @param {string} query e.g. '(min-width: 768px)'
 * @param {{ defaultValue?: boolean }} [options] value used when matchMedia is unavailable
 * @returns {boolean}
 */
export function useMediaQuery(query, { defaultValue = false } = {}) {
  const subscribe = useCallback(
    (notify) => {
      const list = getMediaQueryList(query);
      if (!list) return () => {};
      if (typeof list.addEventListener === 'function') {
        list.addEventListener('change', notify);
        return () => list.removeEventListener('change', notify);
      }
      list.addListener(notify);
      return () => list.removeListener(notify);
    },
    [query],
  );
  const getSnapshot = () => getMediaQueryList(query)?.matches ?? defaultValue;
  return useSyncExternalStore(subscribe, getSnapshot, () => defaultValue);
}

/** True when the person asked the OS for reduced motion. */
export function usePrefersReducedMotion() {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}

/** True on touch-first devices (primary pointer is coarse): use 44 px targets, no hover-only UI. */
export function usePointerCoarse() {
  return useMediaQuery('(pointer: coarse)');
}
