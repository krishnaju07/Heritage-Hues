/*
 * Generic hooks (docs/ARCHITECTURE.md §12.3). No app state, no stores.
 */
export { useHotkeys } from './useHotkeys.js';
export {
  parseHotkey,
  parseHotkeys,
  matchesHotkey,
  formatHotkey,
  formatHotkeyParts,
  toAriaKeyShortcuts,
  isTypingTarget,
  isApplePlatform,
} from './hotkeys.js';
export { useElementSize } from './useElementSize.js';
export { useEventListener } from './useEventListener.js';
export { useDebouncedCallback, debounce } from './useDebouncedCallback.js';
export { useLatest } from './useLatest.js';
export { useMediaQuery, usePrefersReducedMotion, usePointerCoarse } from './useMediaQuery.js';
export { useLocalStorageState } from './useLocalStorageState.js';
export { useFocusTrap } from './useFocusTrap.js';
export { getFocusableElements, focusElement, FOCUSABLE_SELECTOR, OVERLAY_ATTRIBUTE } from './focus.js';
export { useScrollLock, lockScroll } from './useScrollLock.js';
export { useDismissableLayer } from './useDismissableLayer.js';
export { registerLayer, isTopLayer, getLayerCount } from './layerStack.js';
export { useControllableState } from './useControllableState.js';
export { useFileDrop, fileMatchesAccept, partitionFiles } from './useFileDrop.js';
export { useRafCallback } from './useRafCallback.js';
