import { Moon, Sun } from 'lucide-react';
import { IconButton } from '@/components/common';
import { useMediaQuery } from '@/hooks';
import { useSettingsStore } from '@/stores';

/** The theme actually showing: an explicit choice, or the OS preference for 'system'. */
export function useResolvedTheme() {
  const theme = useSettingsStore((s) => s.theme);
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  if (theme === 'dark' || theme === 'light') return theme;
  return systemDark ? 'dark' : 'light';
}

/**
 * Light / dark switch for the studio. Pressing it pins the opposite of what is
 * showing (so 'system' becomes an explicit choice).
 * @param {{ size?: 'sm'|'md'|'lg', tooltipSide?: 'top'|'bottom'|'left'|'right' }} props
 */
export function ThemeToggle({ size = 'md', tooltipSide = 'bottom' }) {
  const setTheme = useSettingsStore((s) => s.setTheme);
  const resolved = useResolvedTheme();
  const dark = resolved === 'dark';
  return (
    <IconButton
      icon={dark ? Sun : Moon}
      label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      size={size}
      tooltipSide={tooltipSide}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    />
  );
}
