import { formatHotkey } from '@/hooks';
import { cx } from '../internal/cx.js';

const TONES = {
  default: 'border-line bg-surface text-ink-muted shadow-[inset_0_-1px_0_var(--color-line)]',
  subtle: 'border-transparent bg-transparent text-ink-subtle',
  inverse: 'border-ink-inverse/25 bg-ink-inverse/10 text-ink-inverse',
};

/**
 * Keyboard key or combo. With `combo` the label follows the platform
 * ('⇧⌘Z' on Apple, 'Ctrl+Shift+Z' elsewhere).
 *
 * @param {{ combo?: string, children?: import('react').ReactNode, tone?: 'default' | 'subtle' | 'inverse', className?: string }} props
 */
export function Kbd({ combo, children, tone = 'default', className }) {
  const label = combo ? formatHotkey(combo) : children;
  return (
    <kbd
      className={cx(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-xs border px-1.5 font-sans text-micro font-medium tabular whitespace-nowrap',
        TONES[tone] ?? TONES.default,
        className,
      )}
    >
      {label}
    </kbd>
  );
}
