import { useEffect } from 'react';
import { useLatest } from './useLatest.js';

/** Resolve an EventTarget, a ref object holding one, or a getter. */
function resolveTarget(target) {
  if (!target) return null;
  if (typeof target === 'function') return target();
  if (typeof target === 'object' && 'current' in target) return target.current;
  return target;
}

/**
 * Subscribe to a DOM event for the lifetime of the component.
 * The handler may change every render without re-subscribing.
 *
 * @param {EventTarget | { current: EventTarget | null } | (() => EventTarget | null) | null} target
 *   window, document, an element, a ref (read when the effect runs) or null to disable.
 * @param {string} type
 * @param {(event: Event) => void} handler
 * @param {boolean | { capture?: boolean, passive?: boolean }} [options]
 */
export function useEventListener(target, type, handler, options) {
  const handlerRef = useLatest(handler);
  const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
  const passive = typeof options === 'object' && options ? options.passive : undefined;

  useEffect(() => {
    const node = resolveTarget(target);
    if (!node || typeof node.addEventListener !== 'function' || !type) return undefined;
    const listener = (event) => handlerRef.current?.(event);
    const listenerOptions = { capture, passive };
    node.addEventListener(type, listener, listenerOptions);
    return () => node.removeEventListener(type, listener, listenerOptions);
  }, [target, type, capture, passive, handlerRef]);
}
