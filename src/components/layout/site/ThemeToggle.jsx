import { Moon, Sun } from 'lucide-react';
import { IconButton } from '@/components/common';
import { useResolvedTheme } from './useResolvedTheme.js';

/** One-click switch between the light (ivory) and dark (charcoal) themes. */
export function ThemeToggle({ className }) {
  const { resolved, setTheme } = useResolvedTheme();
  const toDark = resolved === 'light';
  return (
    <IconButton
      icon={toDark ? Moon : Sun}
      label={toDark ? 'Switch to dark theme' : 'Switch to light theme'}
      onClick={() => setTheme(toDark ? 'dark' : 'light')}
      className={className}
    />
  );
}
