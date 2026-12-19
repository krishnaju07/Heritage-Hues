import { useEffect, useMemo, useRef } from 'react';
import { useLatest } from './useLatest.js';

const raf = (cb) =>
  typeof requestAnimationFrame === 'function' ? requestAnimationFrame(cb) : setTimeout(cb, 16);
const cancelRaf = (id) =>
  typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id);

/**
 * Coalesce calls to at most one per animation frame, invoked with the latest
 * arguments (pointer moves, scroll, resize). `flush()` runs a pending call now,
 * `cancel()` drops it. Pending frames are cancelled on unmount.
 *
 * @template {(...args: any[]) => void} F
 * @param {F} fn
 * @returns {F & { flush: () => void, cancel: () => void }}
 */
export function useRafCallback(fn) {
  const fnRef = useLatest(fn);
  const frameRef = useRef(0);
  const argsRef = useRef(null);

  const callback = useMemo(() => {
    const run = () => {
      frameRef.current = 0;
      const args = argsRef.current;
      argsRef.current = null;
      if (args) fnRef.current(...args);
    };
    const scheduled = (...args) => {
      argsRef.current = args;
      if (!frameRef.current) frameRef.current = raf(run);
    };
    scheduled.flush = () => {
      if (!frameRef.current) return;
      cancelRaf(frameRef.current);
      run();
    };
    scheduled.cancel = () => {
      if (frameRef.current) cancelRaf(frameRef.current);
      frameRef.current = 0;
      argsRef.current = null;
    };
    return scheduled;
  }, [fnRef]);

  useEffect(() => () => callback.cancel(), [callback]);
  return callback;
}
