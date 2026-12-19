import { MotionConfig } from 'framer-motion';
import { ConfirmProvider } from '../overlays/ConfirmProvider.jsx';
import { TooltipProvider } from '../overlays/TooltipProvider.jsx';
import { ToastProvider } from '../toast/ToastProvider.jsx';
import { ThemeProvider } from './ThemeProvider.jsx';

/**
 * Every provider the UI kit needs, in order: Framer Motion honouring the OS
 * reduced-motion setting, theme, tooltip timing, toasts, confirm dialogs.
 * The app wraps it with the stored theme (src/app/providers.jsx); the dev lab
 * and tests pass a theme directly.
 *
 * @param {object} props
 * @param {'light' | 'dark' | 'system'} [props.theme='system']
 * @param {(theme: 'light' | 'dark' | 'system') => void} [props.onThemeChange]
 * @param {import('react').ReactNode} props.children
 */
export function UIProviders({ theme = 'system', onThemeChange, children }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider theme={theme} onThemeChange={onThemeChange}>
        <TooltipProvider>
          <ToastProvider>
            <ConfirmProvider>{children}</ConfirmProvider>
          </ToastProvider>
        </TooltipProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
