import { useCallback, useInsertionEffect, useRef, useState } from 'react';

/**
 * State that is either controlled (a `value` prop is given) or uncontrolled
 * (internal, seeded by `defaultValue`). The setter accepts a value or an
 * updater and calls `onChange` only when the value actually changes.
 *
 * @template T
 * @param {{ value?: T, defaultValue?: T, onChange?: (value: T) => void }} options
 * @returns {[T, (next: T | ((previous: T) => T)) => void]}
 */
export function useControllableState({ value, defaultValue, onChange }) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const current = isControlled ? value : internal;

  // Latest committed value; also advanced optimistically by the setter so that
  // several updater calls inside one event chain correctly.
  const currentRef = useRef(current);
  const onChangeRef = useRef(onChange);
  const controlledRef = useRef(isControlled);
  useInsertionEffect(() => {
    currentRef.current = current;
    onChangeRef.current = onChange;
    controlledRef.current = isControlled;
  });

  const setValue = useCallback((next) => {
    const previous = currentRef.current;
    const resolved = typeof next === 'function' ? next(previous) : next;
    if (Object.is(resolved, previous)) return;
    currentRef.current = resolved;
    // Wrapped so a function value is stored, not called as an updater.
    if (!controlledRef.current) setInternal(() => resolved);
    onChangeRef.current?.(resolved);
  }, []);

  return [current, setValue];
}
