import { useInsertionEffect, useRef } from 'react';

/**
 * Ref that always holds the latest value. Lets event handlers and effects read
 * fresh props without re-subscribing listeners on every render.
 * @template T
 * @param {T} value
 * @returns {{ readonly current: T }}
 */
export function useLatest(value) {
  const ref = useRef(value);
  // Insertion effects run before layout effects, so children's layout effects
  // and every event handler already see the committed value.
  useInsertionEffect(() => {
    ref.current = value;
  });
  return ref;
}
