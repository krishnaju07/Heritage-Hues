/*
 * Progress reporting and cancellation for multi-step exports. One export has
 * one scheduler (engine/cooperative.js): coarse steps and the fine-grained
 * units of every render inside it share the same ~40 ms work budget, so the
 * page keeps painting and Cancel is seen within one slice of work.
 */
import { createScheduler, throwIfAborted } from '@/engine/cooperative.js';

export { throwIfAborted };

const lowerFirst = (text) => (text ? text.charAt(0).toLowerCase() + text.slice(1) : text);

/**
 * Step counter that checks the AbortSignal before every step and reports `{ step, total, label }`
 * (step only ever grows, by one, up to total).
 * @param {((progress: { step: number, total: number, label: string }) => void) | undefined} onProgress
 * @param {AbortSignal | undefined} signal
 * @param {number} total
 */
export function createProgress(onProgress, signal, total) {
  let step = 0;
  const report = (label) => {
    step = Math.min(total, step + 1);
    if (typeof onProgress === 'function') onProgress({ step, total, label });
  };
  const scheduler = createScheduler({ signal });
  return {
    total,
    /** Steps reported so far. */
    get current() {
      return step;
    },
    signal,
    check: () => throwIfAborted(signal),
    /** Synchronous step: check, report (no yield). */
    advance(label) {
      throwIfAborted(signal);
      report(label);
    },
    /** Cooperative step: check, report, and hand the main thread back if the work budget is spent. */
    async step(label) {
      throwIfAborted(signal);
      report(label);
      throwIfAborted(signal);
      await scheduler.checkpoint(null);
    },
    /** Always yield once (before a long single call, so the last progress shows first). */
    pause: () => scheduler.yieldNow(),
    /**
     * Scheduler for a cooperative render (renderGarmentAsync & co.): each of its progress units
     * becomes one step, labelled "<prefix>: <unit>".
     * @param {string} [prefix]
     * @returns {import('@/engine/cooperative.js').Scheduler}
     */
    renderScheduler(prefix = '') {
      return {
        signal,
        check: () => throwIfAborted(signal),
        yieldNow: scheduler.yieldNow,
        checkpoint(unit) {
          throwIfAborted(signal);
          if (typeof unit === 'string') report(prefix ? `${prefix}: ${lowerFirst(unit)}` : unit);
          return scheduler.checkpoint(null);
        },
      };
    },
  };
}
