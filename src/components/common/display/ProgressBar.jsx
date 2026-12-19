import { motion } from 'framer-motion';
import { clamp } from '@/utils';
import { cx } from '../internal/cx.js';
import { useReducedMotionSafe } from '../motion/useReducedMotionSafe.js';

/**
 * Progress for exports and uploads. Pass `value` (0…max) for determinate
 * progress, or null/undefined for indeterminate.
 *
 * @param {object} props
 * @param {number | null} [props.value]
 * @param {number} [props.max=1]
 * @param {string} props.label         accessible name, shown unless hideLabel
 * @param {boolean} [props.hideLabel]
 * @param {boolean} [props.showValue]  percentage at the right
 * @param {'sm' | 'md'} [props.size='sm']
 */
export function ProgressBar({ value, max = 1, label, hideLabel = false, showValue = false, size = 'sm', className }) {
  const { reduced } = useReducedMotionSafe();
  const determinate = typeof value === 'number' && Number.isFinite(value) && max > 0;
  const ratio = determinate ? clamp(value / max, 0, 1) : 0;
  const percent = Math.round(ratio * 100);

  return (
    <div className={cx('grid gap-1.5', className)}>
      {!hideLabel || (showValue && determinate) ? (
        <div className="flex items-baseline justify-between gap-3 text-label">
          <span className={cx('text-ink-muted', hideLabel && 'sr-only')}>{label}</span>
          {showValue && determinate ? <span className="tabular text-ink">{percent}%</span> : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={determinate ? percent : undefined}
        aria-valuetext={determinate ? `${percent}%` : 'In progress'}
        className={cx('relative overflow-hidden rounded-full bg-line', size === 'md' ? 'h-1.5' : 'h-1')}
      >
        {determinate ? (
          <div
            className="absolute inset-0 origin-left bg-primary transition-transform duration-200 ease-out-quint"
            style={{ transform: `scaleX(${ratio})` }}
          />
        ) : reduced ? (
          <div className="absolute inset-0 bg-primary opacity-40" />
        ) : (
          <motion.div
            className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-primary"
            initial={{ x: '-100%' }}
            animate={{ x: '250%' }}
            transition={{ duration: 1.3, ease: [0.65, 0, 0.35, 1], repeat: Infinity }}
          />
        )}
      </div>
    </div>
  );
}
