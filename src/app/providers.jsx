import { UIProviders } from '@/components/common';

/*
 * The settings store (docs/ARCHITECTURE.md §11) is built by the state module.
 * Resolved through a glob so the app still boots (system theme, no setter)
 * before src/stores/index.js exists; Vite re-evaluates the glob when it appears.
 */
const storesModule = Object.values(import.meta.glob('../stores/index.js', { eager: true }))[0];
const FALLBACK_SETTINGS = Object.freeze({ theme: 'system', setTheme: undefined });
const useSettingsStore = storesModule?.useSettingsStore ?? ((selector) => selector(FALLBACK_SETTINGS));

const selectTheme = (state) => state.theme;
const selectSetTheme = (state) => state.setTheme;

/**
 * App-wide providers: the UI kit's providers (MotionConfig reducedMotion="user",
 * theme, tooltips, toasts, confirm) with the theme read from the settings store.
 *
 * @param {object} props
 * @param {'light' | 'dark' | 'system'} [props.theme] override the stored theme (tests)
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
