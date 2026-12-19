/*
 * useSettingsStore (ARCHITECTURE §11): the colour theme, persisted in
 * localStorage under STORAGE_KEYS.theme and validated on every read. Other
 * tabs' changes are followed through the `storage` event.
 */
import { create } from 'zustand';
import { STORAGE_KEYS } from '@/constants';
import { reportError } from '@/utils';

export const THEMES = Object.freeze(['light', 'dark', 'system']);
// Light by default: the client prefers the ivory studio over following a dark phone setting.
const DEFAULT_THEME = 'light';

const isTheme = (value) => typeof value === 'string' && THEMES.includes(value);

/** Stored theme, or 'light' when missing, invalid or storage is blocked. */
export function readStoredTheme(storage = globalThis.localStorage) {
  try {
    const value = storage?.getItem(STORAGE_KEYS.theme);
    return isTheme(value) ? value : DEFAULT_THEME;
  } catch (error) {
    reportError(error, 'settings: theme could not be read');
    return DEFAULT_THEME;
  }
}

export const useSettingsStore = create((set, get) => ({
  theme: readStoredTheme(),

  /** @param {'light'|'dark'|'system'} theme invalid values are ignored */
  setTheme(theme) {
    if (!isTheme(theme) || theme === get().theme) return;
    set({ theme });
    try {
      globalThis.localStorage?.setItem(STORAGE_KEYS.theme, theme);
    } catch (error) {
      // Blocked storage (private mode, sandbox): the theme still applies for this visit.
      reportError(error, 'settings: theme could not be saved');
    }
  },
}));

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEYS.theme) return;
    const theme = isTheme(event.newValue) ? event.newValue : DEFAULT_THEME;
    if (theme !== useSettingsStore.getState().theme) useSettingsStore.setState({ theme });
  });
}
