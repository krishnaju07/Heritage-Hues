import { useMemo } from 'react';
import { useReducedMotionConfig } from 'framer-motion';

/** Motion tokens (docs/DESIGN_SYSTEM.md): seconds, for Framer Motion. */
export const MOTION_DURATIONS = Object.freeze({ fast: 0.15, base: 0.2, slow: 0.28 });
/** ease-out-quint, same curve as the CSS token. */
export const EASE_OUT_QUINT = Object.freeze([0.22, 1, 0.36, 1]);
/** Reduced motion: no movement, fades of at most 120 ms. */
const REDUCED_FADE = 0.12;

/**
 * Motion settings that respect reduced motion (MotionConfig reducedMotion="user"
 * or the OS setting).
 *
 * ```jsx
 * const { transition, distance } = useReducedMotionSafe();
 * <motion.div initial={{ opacity: 0, y: distance(12) }} animate={{ opacity: 1, y: 0 }} transition={transition('slow')} />
 * ```
 * @returns {{
 *   reduced: boolean,
 *   transition: (speed?: 'fast' | 'base' | 'slow', extra?: object) => object,
 *   distance: (px: number) => number,
 * }}
 */
export function useReducedMotionSafe() {
  const reduced = Boolean(useReducedMotionConfig());
  return useMemo(
    () => ({
      reduced,
      transition: (speed = 'base', extra = {}) => {
        const duration = MOTION_DURATIONS[speed] ?? MOTION_DURATIONS.base;
        return reduced
          ? { duration: Math.min(duration, REDUCED_FADE), ease: 'linear', ...extra }
          : { duration, ease: EASE_OUT_QUINT, ...extra };
      },
      distance: (px) => (reduced ? 0 : px),
    }),
    [reduced],
  );
}
