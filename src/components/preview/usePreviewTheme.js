import { useEffect, useState } from 'react';

/*
 * Previews are images (engine renders, SVG flats), so they cannot follow the
 * theme through Tailwind classes. This reads the theme actually on screen
 * (`data-theme` on <html>, set by ThemeProvider) and the outline token for
 * flats, and re-reads both whenever the theme changes.
 */

const OUTLINE_TOKEN = '--color-ink-subtle';

function readTheme() {
  if (typeof document === 'undefined') return { theme: 'light', outline: null };
  const root = document.documentElement;
  const theme = root.dataset.theme === 'dark' ? 'dark' : 'light';
  // Light theme keeps the flats' own dark ink; dark surfaces need a lighter outline to read.
  const outline = theme === 'dark' ? getComputedStyle(root).getPropertyValue(OUTLINE_TOKEN).trim() || null : null;
  return { theme, outline };
}

/**
 * @returns {{ theme: 'light' | 'dark', outline: string | null }}
 *   outline: silhouette ink for garment flats on the current surfaces (null = the flat's default ink)
 */
export function usePreviewTheme() {
  const [state, setState] = useState(readTheme);
  useEffect(() => {
    const root = document.documentElement;
    const update = () =>
      setState((previous) => {
        const next = readTheme();
        return next.theme === previous.theme && next.outline === previous.outline ? previous : next;
      });
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return state;
}
