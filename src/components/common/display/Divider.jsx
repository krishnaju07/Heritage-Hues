import { cx } from '../internal/cx.js';

/**
 * Hairline rule. With `label` it becomes an editorial section break
 * ("—— FABRIC ——").
 *
 * @param {object} props
 * @param {'horizontal' | 'vertical'} [props.orientation='horizontal']
 * @param {import('react').ReactNode} [props.label]
 * @param {boolean} [props.decorative=true] false: exposed as a separator to assistive tech
 */
export function Divider({ orientation = 'horizontal', label, decorative = true, className }) {
  const semantics = decorative ? { role: 'none' } : { role: 'separator', 'aria-orientation': orientation };
  if (label && orientation === 'horizontal') {
    return (
      <div {...semantics} className={cx('flex items-center gap-3', className)}>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        <span className="type-eyebrow text-ink-subtle">{label}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>
    );
  }
  return (
    <div
      {...semantics}
      className={cx(orientation === 'vertical' ? 'w-px self-stretch bg-line' : 'h-px w-full bg-line', className)}
    />
  );
}
