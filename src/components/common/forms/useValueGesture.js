import { useCallback, useEffect, useRef } from 'react';
import { useLatest, useRafCallback } from '@/hooks';

/**
 * Turn pointer drags, held keys and typed values into history-friendly
 * gestures: onChangeStart once, onChange at most once per frame (deduped),
 * onChangeEnd once. A store can open one undo entry per gesture.
 *
 * @param {{ onChange?: (value: number) => void, onChangeStart?: () => void, onChangeEnd?: (value: number) => void }} handlers
 * @returns {{ begin: () => void, change: (value: number) => void, set: (value: number) => void, end: () => void, commit: (value: number) => void, isActive: () => boolean }}
 */
export function useValueGesture(handlers) {
  const latest = useLatest(handlers);
  const activeRef = useRef(false);
  const lastRef = useRef(null);

  const emit = useRafCallback((value) => {
    if (Object.is(value, lastRef.current)) return;
    lastRef.current = value;
    latest.current.onChange?.(value);
  });

  const begin = useCallback(() => {
    if (activeRef.current) return;
    activeRef.current = true;
    lastRef.current = null;
    latest.current.onChangeStart?.();
  }, [latest]);

  const end = useCallback(() => {
    if (!activeRef.current) return;
    emit.flush();
    activeRef.current = false;
    latest.current.onChangeEnd?.(lastRef.current);
  }, [emit, latest]);

  const change = useCallback(
    (value) => {
      if (!activeRef.current) begin();
      emit(value);
    },
    [begin, emit],
  );

  /** Change without waiting for the next frame (key presses read the new value at once). */
  const set = useCallback(
    (value) => {
      change(value);
      emit.flush();
    },
    [change, emit],
  );

  /** A complete one-shot gesture (typed value, reset). */
  const commit = useCallback(
    (value) => {
      begin();
      emit(value);
      end();
    },
    [begin, emit, end],
  );

  // Never leave a gesture open (e.g. the control unmounts mid-drag).
  useEffect(() => end, [end]);

  return { begin, change, set, end, commit, isActive: () => activeRef.current };
}
