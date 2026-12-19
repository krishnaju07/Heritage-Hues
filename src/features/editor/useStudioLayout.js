import { useMediaQuery } from '@/hooks';

/** Breakpoints of the studio (match Tailwind's md = 768px and xl = 1280px). */
export const STUDIO_BREAKPOINTS = Object.freeze({ tablet: 768, desktop: 1280 });

/**
 * Studio layout for the current viewport:
 * - 'desktop' (≥ 1280): rail + docked library, canvas, docked inspector
 * - 'tablet' (768–1279): rail, canvas, one side panel at a time as an overlay
 * - 'phone' (< 768): full-screen canvas, bottom tab bar opening sheets
 * @returns {'desktop'|'tablet'|'phone'}
 */
export function useStudioLayout() {
  const desktop = useMediaQuery(`(min-width: ${STUDIO_BREAKPOINTS.desktop}px)`, {
    defaultValue: true,
  });
  const tablet = useMediaQuery(`(min-width: ${STUDIO_BREAKPOINTS.tablet}px)`, {
    defaultValue: true,
  });
  if (desktop) return 'desktop';
  return tablet ? 'tablet' : 'phone';
}
