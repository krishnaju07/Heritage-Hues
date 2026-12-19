import { useEffect, useMemo } from 'react';
import { useLatest } from './useLatest.js';

/**
 * @typedef {((...args: any[]) => void) & { flush: () => void, cancel: () => void, pending: () => boolean }} Debounced
 */

/**
 * Trailing-edge debounce with flush/cancel and an optional maxWait.
 * @param {(...args: any[]) => void} fn
 * @param {number | (() => number)} wait milliseconds, or a getter read on every call
 * @param {{ maxWait?: number | (() => number | undefined) }} [options]
 * @returns {Debounced}
 */
export function debounce(fn, wait, { maxWait } = {}) {
  if (typeof fn !== 'function') throw new TypeError('debounce: fn must be a function');
  const read = (value) => (typeof value === 'function' ? value() : value);
  let timer = null;
  let maxTimer = null;
  let lastArgs = null;

  const clearTimers = () => {
    clearTimeout(timer);
    clearTimeout(maxTimer);
    timer = null;
    maxTimer = null;
  };
  const invoke = () => {
    clearTimers();
    const args = lastArgs;
    lastArgs = null;
    if (args) fn(...args);
  };

  function debounced(...args) {
    lastArgs = args;
    clearTimeout(timer);
    timer = setTimeout(invoke, Math.max(0, Number(read(wait)) || 0));
    const max = read(maxWait);
    if (max != null && maxTimer == null) maxTimer = setTimeout(invoke, Math.max(0, Number(max) || 0));
  }
  debounced.flush = () => {
    if (lastArgs) invoke();
  };
  debounced.cancel = () => {
    clearTimers();
    lastArgs = null;
  };
  debounced.pending = () => lastArgs !== null;
  return debounced;
}

/**
 * Stable debounced callback that always calls the latest `fn`.
 * Pending calls are cancelled on unmount, or flushed with `flushOnUnmount`
 * (autosave, "save on leave").
 *
 * @param {(...args: any[]) => void} fn
 * @param {number} ms
 * @param {{ flushOnUnmount?: boolean, maxWait?: number }} [options]
 * @returns {Debounced}
 */
export function useDebouncedCallback(fn, ms, { flushOnUnmount = false, maxWait } = {}) {
  const fnRef = useLatest(fn);
  const optionsRef = useLatest({ ms, flushOnUnmount, maxWait });

  const debounced = useMemo(
    () =>
      debounce((...args) => fnRef.current(...args), () => optionsRef.current.ms, {
        maxWait: () => optionsRef.current.maxWait,
      }),
    [fnRef, optionsRef],
  );

  useEffect(
    () => () => {
      if (optionsRef.current.flushOnUnmount) debounced.flush();
      else debounced.cancel();
    },
    [debounced, optionsRef],
  );

  return debounced;
}
