import { useId } from 'react';
import { cx } from '../internal/cx.js';
import { OverlayClose, OverlayFooter, OverlayHeader } from './DialogParts.jsx';
import { ModalFrame } from './ModalFrame.jsx';

const SIZES = {
  sm: 'sm:max-w-[25rem]',
  md: 'sm:max-w-[32.5rem]',
  lg: 'sm:max-w-[45rem]',
  xl: 'sm:max-w-[60rem]',
};

/**
 * Modal dialog: focus trap, scroll lock, Escape and scrim press close it,
 * focus returns to what was focused before. Labelled by `title` (or
 * `aria-label`), described by `description`. On phones it rises from the
 * bottom edge; from `sm` up it is centred.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {import('react').ReactNode} [props.title]
 * @param {import('react').ReactNode} [props.description]
 * @param {string} [props.eyebrow]          small-caps line above the title
 * @param {import('react').ReactNode} [props.children]
 * @param {import('react').ReactNode} [props.footer] action buttons
 * @param {'sm' | 'md' | 'lg' | 'xl'} [props.size='md']
 * @param {'dialog' | 'alertdialog'} [props.role='dialog']
 * @param {{ current: HTMLElement | null }} [props.initialFocusRef]
 * @param {{ current: HTMLElement | null }} [props.returnFocusRef]
 * @param {boolean} [props.closeOnOutsidePress=true]
 * @param {boolean} [props.closeOnEscape=true]
 * @param {boolean} [props.showClose=true]
 * @param {string} [props['aria-label']]   when there is no visible title
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  eyebrow,
  children,
  footer,
  size = 'md',
  role = 'dialog',
  initialFocusRef,
  returnFocusRef,
  closeOnOutsidePress = true,
  closeOnEscape = true,
  showClose = true,
  className,
  bodyClassName,
  'aria-label': ariaLabel,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const close = () => onOpenChange?.(false);
  const hasBody = children !== undefined && children !== null && children !== false;
  if (open && !title && !ariaLabel) throw new Error('Dialog needs a `title` or an `aria-label`.');

  return (
    <ModalFrame
      open={open}
      onClose={close}
      role={role}
      placement="center"
      initialFocusRef={initialFocusRef}
      returnFocusRef={returnFocusRef}
      closeOnOutsidePress={closeOnOutsidePress}
      closeOnEscape={closeOnEscape}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : ariaLabel}
      aria-describedby={description ? descriptionId : undefined}
      className={cx(
        'w-full max-h-[calc(100dvh-1.5rem)] rounded-lg border border-line sm:max-h-[calc(100dvh-3rem)]',
        SIZES[size] ?? SIZES.md,
        className,
      )}
    >
      <OverlayHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        titleId={titleId}
        descriptionId={descriptionId}
        className={cx('px-6 pt-6', showClose && 'pr-14', hasBody ? 'pb-1' : 'pb-6')}
      />
      {hasBody ? (
        <div className={cx('min-h-0 flex-1 overflow-y-auto px-6 py-5 scrollbar-thin', bodyClassName)}>{children}</div>
      ) : null}
      {footer ? <OverlayFooter>{footer}</OverlayFooter> : null}
      {showClose ? <OverlayClose onClose={close} /> : null}
    </ModalFrame>
  );
}
