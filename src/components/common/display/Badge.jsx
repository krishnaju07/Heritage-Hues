import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';

const SOFT = {
  neutral: 'border-line bg-sunken text-ink-muted',
  primary: 'border-primary/20 bg-primary-soft text-primary-text',
  accent: 'border-accent/30 bg-accent-soft text-accent-text',
  success: 'border-success/25 bg-success/10 text-success',
  warning: 'border-warning/25 bg-warning/10 text-warning',
  danger: 'border-danger/25 bg-danger-soft text-danger',
};

const OUTLINE = {
  neutral: 'border-line-strong text-ink-muted',
  primary: 'border-primary/40 text-primary-text',
  accent: 'border-accent/60 text-accent-text',
  success: 'border-success/40 text-success',
  warning: 'border-warning/40 text-warning',
  danger: 'border-danger/40 text-danger',
};

/**
 * Small status or tag label ('Saved', 'Archive 04', 'SPRING / SUMMER').
 * Tags are the one place pills are allowed.
 *
 * @param {object} props
 * @param {'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger'} [props.tone='neutral']
 * @param {'soft' | 'outline'} [props.variant='soft']
 * @param {'sm' | 'md'} [props.size='sm']
 * @param {boolean} [props.caps]  small-caps eyebrow lettering (seasons, look numbers)
 * @param {import('react').ElementType} [props.icon]
 */
export function Badge({ tone = 'neutral', variant = 'soft', size = 'sm', caps = false, icon, className, children }) {
  const palette = variant === 'outline' ? OUTLINE : SOFT;
  return (
    <span
      className={cx(
        'inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap rounded-full border font-medium',
        size === 'md' ? 'h-6 px-2.5 text-label' : 'h-5 px-2 text-micro',
        caps && 'type-eyebrow',
        palette[tone] ?? palette.neutral,
        className,
      )}
    >
      {renderIcon(icon, { size: size === 'md' ? 13 : 11, strokeWidth: 2 })}
      <span className="truncate">{children}</span>
    </span>
  );
}
