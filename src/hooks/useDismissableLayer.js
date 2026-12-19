import { useEffect } from 'react';
import { registerLayer } from './layerStack.js';
import { useLatest } from './useLatest.js';

const NO_REFS = [];

/**
 * Register an open overlay in the shared layer stack. Only the top-most layer
 * receives Escape and presses outside itself.
 *
 * @param {object} options
 * @param {boolean} [options.enabled=true] register while true (false during exit animations)
 * @param {Array<{ current: Element | null }>} [options.refs] elements counted as inside (content, trigger)
 * @param {(event: KeyboardEvent) => void} [options.onEscape] omit to ignore Escape
 * @param {(event: PointerEvent) => void} [options.onOutsidePress] omit to ignore outside presses
 */
export function useDismissableLayer({ enabled = true, refs = NO_REFS, onEscape, onOutsidePress }) {
  const latest = useLatest({ refs, onEscape, onOutsidePress });

  useEffect(() => {
    if (!enabled) return undefined;
    return registerLayer({
      contains(target) {
        if (!(target instanceof Node)) return false;
        return latest.current.refs.some((ref) => ref?.current?.contains?.(target));
      },
      getHandlers() {
        const { onEscape: escape, onOutsidePress: outside } = latest.current;
        return { onEscape: escape, onOutsidePress: outside };
      },
    });
  }, [enabled, latest]);
}
