import { useMediaQuery } from '@/hooks';
import { useSettingsStore } from '@/stores';

/**
 * The theme setting and the theme actually on screen ('system' resolved through the OS).
 * @returns {{ theme: 'light'|'dark'|'system', resolved: 'light'|'dark', setTheme: (t: string) => void }}
 */
export function useResolvedTheme() {
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const resolved = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;
  return { theme, resolved, setTheme };
}
