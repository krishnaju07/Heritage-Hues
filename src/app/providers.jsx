import { UIProviders } from '@/components/common';
import { useSettingsStore } from '@/stores';

const selectTheme = (state) => state.theme;
const selectSetTheme = (state) => state.setTheme;

/**
 * App-wide providers: the UI kit's providers (MotionConfig reducedMotion="user",
 * theme, tooltips, toasts, confirm) with the theme read from the settings store
 * (docs/ARCHITECTURE.md §11).
 *
 * @param {object} props
 * @param {'light' | 'dark' | 'system'} [props.theme] override the stored theme (tests, previews)
 * @param {import('react').ReactNode} props.children
 */
export function AppProviders({ theme: themeOverride, children }) {
  const storedTheme = useSettingsStore(selectTheme);
  const setTheme = useSettingsStore(selectSetTheme);
  return (
    <UIProviders theme={themeOverride ?? storedTheme} onThemeChange={setTheme}>
      {children}
    </UIProviders>
  );
}
