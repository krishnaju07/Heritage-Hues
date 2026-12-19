import { createContext, useContext, useLayoutEffect, useMemo } from 'react';
import { useMediaQuery } from '@/hooks';
import { applyDocumentTheme } from './applyDocumentTheme.js';

export const THEMES = Object.freeze(['light', 'dark', 'system']);

const ThemeContext = createContext(null);

/**
 * Applies the theme as `data-theme` on <html> (the tokens in
 * src/styles/index.css switch on it), instantly: colour transitions are held
 * for the switch. 'system' follows prefers-color-scheme live. Unknown values
 * fall back to 'system'.
 *
 * @param {object} props
 * @param {'light' | 'dark' | 'system'} [props.theme='system']
 * @param {(theme: 'light' | 'dark' | 'system') => void} [props.onThemeChange] exposed as useTheme().setTheme
 * @param {import('react').ReactNode} props.children
 */
export function ThemeProvider({ theme = 'system', onThemeChange, children }) {
  const choice = THEMES.includes(theme) ? theme : 'system';
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const resolvedTheme = choice === 'system' ? (prefersDark ? 'dark' : 'light') : choice;

  // Layout effect: the new theme is on <html> before the browser paints.
  useLayoutEffect(() => {
    applyDocumentTheme(resolvedTheme);
  }, [resolvedTheme]);

  const value = useMemo(
    () => ({
      theme: choice,
      resolvedTheme,
      setTheme: (next) => {
        if (!THEMES.includes(next)) throw new Error(`Unknown theme "${next}"`);
        onThemeChange?.(next);
      },
      canChange: typeof onThemeChange === 'function',
    }),
    [choice, resolvedTheme, onThemeChange],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * Current theme choice and the theme actually shown.
 * @returns {{ theme: 'light' | 'dark' | 'system', resolvedTheme: 'light' | 'dark', setTheme: (theme: string) => void, canChange: boolean }}
 */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme() must be used inside <ThemeProvider> (see src/app/providers.jsx).');
  return context;
}
