/*
 * Run low-priority work once the browser is idle: after an optional delay,
 * through requestIdleCallback where it exists (a plain timer elsewhere, e.g.
 * Safari without the flag).
 */

/**
 * @param {() => void} callback
 * @param {{ delay?: number, timeout?: number }} [options]
 *   delay: ms to wait before asking for idle time; timeout: longest wait for idle time
 * @returns {() => void} cancel
 */
export function scheduleIdle(callback, { delay = 0, timeout = 2000 } = {}) {
  const idle = typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function';
  let idleId = 0;
  let timer = setTimeout(() => {
    timer = 0;
    if (!idle) {
      callback();
      return;
    }
    idleId = window.requestIdleCallback(
      () => {
        idleId = 0;
        callback();
      },
      { timeout },
    );
  }, delay);
  return () => {
    if (timer) clearTimeout(timer);
    if (idleId) window.cancelIdleCallback(idleId);
    timer = 0;
    idleId = 0;
  };
}
