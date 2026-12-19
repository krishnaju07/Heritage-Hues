import { X } from 'lucide-react';
import { IconButton } from '../buttons/IconButton.jsx';
import { cx } from '../internal/cx.js';

/**
 * Editorial header shared by Dialog and Sheet: gold eyebrow, serif title,
 * muted description.
 */
export function OverlayHeader({ eyebrow, title, description, titleId, descriptionId, className, children }) {
  if (!eyebrow && !title && !description && !children) return null;
  return (
    <header className={cx('shrink-0', className)}>
      {eyebrow ? <p className="type-eyebrow mb-2 text-accent-text">{eyebrow}</p> : null}
      {title ? (
        <h2 id={titleId} className="type-serif text-heading text-headline">
          {title}
        </h2>
      ) : null}
      {description ? (
        <p id={descriptionId} className="mt-1.5 max-w-prose text-body text-ink-muted">
          {description}
        </p>
      ) : null}
      {children}
    </header>
  );
}

/** Right-aligned action row with a hairline above. */
export function OverlayFooter({ className, children }) {
  return (
    <footer className={cx('flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-6 py-4', className)}>
      {children}
    </footer>
  );
}

/** Top-right close button (rendered last so it is not the first focus stop). */
export function OverlayClose({ onClose, className, label = 'Close' }) {
  return (
    <IconButton
      icon={X}
      label={label}
      size="sm"
      tooltipSide="bottom"
      className={cx('absolute right-3 top-3', className)}
      onClick={onClose}
    />
  );
}
