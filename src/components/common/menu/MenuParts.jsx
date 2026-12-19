import { cx } from '../internal/cx.js';

/** Hairline between groups of menu items. */
export function MenuSeparator({ className }) {
  return <div role="separator" className={cx('-mx-1 my-1 h-px bg-line', className)} />;
}

/** Small-caps heading above a group of items (not focusable). */
export function MenuLabel({ children, className }) {
  return (
    <div role="presentation" className={cx('type-eyebrow px-2 pb-1 pt-2 text-ink-subtle', className)}>
      {children}
    </div>
  );
}
