/*
 * Cooperative rendering. Long renders are written once, as synchronous step
 * generators that `yield` at safe points between pieces of work:
 *
 *   yield 'Printing the bodice'   a progress unit (counted, reported, then a chance to yield)
 *   yield null                    a tick: only a chance to yield (inside one unit)
 *
 * `runSteps` drains a generator in one go (live renders, thumbnails: exactly the old synchronous
 * behaviour). `runStepsCooperatively` drains it through a scheduler that hands the main thread back
 * to the browser whenever ~40 ms of work have passed, checks the AbortSignal at every safe point and
 * reports each unit, so exports keep the page responsive and cancel promptly. Both drivers run the
 * very same drawing code in the same order, so their pixels are identical.
 */
import { AppError } from '@/utils/errors.js';

/** Work between two yields to the browser, ms (well under the 50 ms long-task threshold). */
export const YIELD_BUDGET_MS = 40;

const clock = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());

/** Throw `export/aborted` (the UI treats it as a quiet cancel) when the signal has fired. */
export function throwIfAborted(signal) {
  if (signal?.aborted) throw new AppError('export/aborted', 'Export cancelled.', { cause: signal.reason });
}

/**
 * Resolve on the next macrotask. A MessageChannel message is not clamped (setTimeout(0) is, to 4 ms
 * after a few nested calls) nor throttled to 1 s in background tabs, and lets input and rendering run.
 * @returns {Promise<void>}
 */
export function nextTask() {
  if (typeof MessageChannel === 'function') {
    return new Promise((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        channel.port2.close();
        resolve();
      };
      channel.port2.postMessage(0);
    });
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Drain a step generator synchronously and return its result.
 * @template T
 * @param {Generator<string|null|undefined, T>} steps
 * @returns {T}
 */
export function runSteps(steps) {
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}

/**
 * @typedef {object} Scheduler
 * @property {AbortSignal|undefined} signal
 * @property {(step?: string|null) => Promise<void>} checkpoint  report a unit (string) and maybe yield
 * @property {() => Promise<void>} yieldNow                     always yield (before a long single call)
 * @property {() => void} check                                 throw when aborted
 */

/**
 * Scheduler for cooperative drains.
 * @param {{ signal?: AbortSignal, onStep?: (label: string) => void, budgetMs?: number, now?: () => number,
 *           yieldTask?: () => Promise<void> }} [options]
 *        onStep is called once per progress unit (string step), in order
 * @returns {Scheduler}
 */
export function createScheduler({ signal, onStep, budgetMs = YIELD_BUDGET_MS, now = clock, yieldTask = nextTask } = {}) {
  let last = now();
  const pause = async () => {
    await yieldTask();
    throwIfAborted(signal);
    last = now();
  };
  return {
    signal,
    check: () => throwIfAborted(signal),
    async checkpoint(step) {
      throwIfAborted(signal);
      if (typeof step === 'string' && typeof onStep === 'function') {
        onStep(step);
        // A cancel from the progress handler itself stops before any more work.
        throwIfAborted(signal);
      }
      if (now() - last >= budgetMs) await pause();
    },
    yieldNow: pause,
  };
}

/**
 * Drain a step generator through a scheduler (see createScheduler).
 * @template T
 * @param {Generator<string|null|undefined, T>} steps
 * @param {Scheduler} scheduler
 * @returns {Promise<T>}
 */
export async function runStepsCooperatively(steps, scheduler) {
  let result = steps.next();
  try {
    while (!result.done) {
      await scheduler.checkpoint(result.value);
      result = steps.next();
    }
  } catch (error) {
    // Close the generator (aborted or failed) so it can never be resumed half-way.
    steps.return?.(undefined);
    throw error;
  }
  return result.value;
}

/**
 * Drain a generator with whichever driver the caller has: a scheduler (cooperative) or none (sync).
 * @template T
 * @param {Generator<string|null|undefined, T>} steps
 * @param {Scheduler|null|undefined} scheduler
 * @returns {T | Promise<T>}
 */
export function drainSteps(steps, scheduler) {
  return scheduler ? runStepsCooperatively(steps, scheduler) : runSteps(steps);
}
