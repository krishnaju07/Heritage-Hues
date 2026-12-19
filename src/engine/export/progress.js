/*
 * Progress reporting and cancellation for multi-step exports.
 */
import { AppError } from '@/utils/errors.js';

/** Throw `export/aborted` when the signal has fired. */
export function throwIfAborted(signal) {
  if (signal?.aborted) throw new AppError('export/aborted', 'Export cancelled.', { cause: signal.reason });
}

/**
 * Step counter that checks the AbortSignal before every step and reports `{ step, total, label }`.
 * @param {((progress: { step: number, total: number, label: string }) => void) | undefined} onProgress
 * @param {AbortSignal | undefined} signal
 * @param {number} total
 */
export function createProgress(onProgress, signal, total) {
  let step = 0;
  return {
    total,
    check: () => throwIfAborted(signal),
    /** @param {string} label */
    advance(label) {
      throwIfAborted(signal);
      step = Math.min(total, step + 1);
      if (typeof onProgress === 'function') onProgress({ step, total, label });
    },
  };
}
