import { createContext, useContext, useMemo } from 'react';

/**
 * @typedef {object} TooltipGroup
 * @property {number} delay        ms before a tooltip opens on hover
 * @property {() => boolean} isWarm a tooltip closed moments ago: open the next one instantly
 * @property {(close: () => void) => void} claim only one tooltip is visible at a time
 * @property {(close: () => void) => void} release
 */

const DEFAULTS = { delay: 500, skipDelay: 300 };

function createGroup(delay, skipDelay) {
  let lastClosedAt = -Infinity;
  let activeClose = null;
  return {
    delay,
    isWarm: () => performance.now() - lastClosedAt < skipDelay,
    claim(close) {
      if (activeClose && activeClose !== close) activeClose();
      activeClose = close;
    },
    release(close) {
      if (activeClose === close) activeClose = null;
      lastClosedAt = performance.now();
    },
  };
}

const fallbackGroup = createGroup(DEFAULTS.delay, DEFAULTS.skipDelay);
const TooltipContext = createContext(fallbackGroup);

/**
 * Shared tooltip timing for the app: the first tooltip waits `delay`, moving
 * along a toolbar shows the next instantly for `skipDelay` ms.
 * @param {{ delay?: number, skipDelay?: number, children: import('react').ReactNode }} props
 */
export function TooltipProvider({ delay = DEFAULTS.delay, skipDelay = DEFAULTS.skipDelay, children }) {
  const group = useMemo(() => createGroup(delay, skipDelay), [delay, skipDelay]);
  return <TooltipContext.Provider value={group}>{children}</TooltipContext.Provider>;
}

/** @returns {TooltipGroup} */
export function useTooltipGroup() {
  return useContext(TooltipContext);
}
