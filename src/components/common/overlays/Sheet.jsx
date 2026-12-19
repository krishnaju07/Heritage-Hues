import { useId, useRef } from 'react';
import { useDragControls } from 'framer-motion';
import { cx } from '../internal/cx.js';
import { useReducedMotionSafe } from '../motion/useReducedMotionSafe.js';
import { OverlayClose, OverlayFooter, OverlayHeader } from './DialogParts.jsx';
import { ModalFrame } from './ModalFrame.jsx';

const SIDE_WIDTHS = { sm: 'sm:w-[22.5rem]', md: 'sm:w-[26.25rem]', lg: 'sm:w-[35rem]' };
/** Distance (px) or flick speed (px/s) that dismisses the bottom sheet. */
const DISMISS_DISTANCE = 140;
const DISMISS_VELOCITY = 650;

function sheetMotion(side, reduced, transition) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: transition('slow') },
      exit: { opacity: 0, transition: transition('base') },
    };
  }
  const hidden = side === 'bottom' ? { y: '100%' } : { x: side === 'left' ? '-100%' : '100%' };
  const shown = side === 'bottom' ? { y: 0 } : { x: 0 };
  return {
    initial: hidden,
    animate: { ...shown, transition: transition('slow') },
    exit: { ...hidden, transition: transition('base') },
  };
}

/**
 * Edge-anchored modal panel: `left` / `right` drawers or a `bottom` sheet for
 * phones. The bottom sheet can be dragged down by its handle to dismiss.
 * Same focus, Escape and scroll behaviour as Dialog.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {'left' | 'right' | 'bottom'} [props.side='right']
 * @param {import('react').ReactNode} [props.title]
 * @param {import('react').ReactNode} [props.description]
 * @param {string} [props.eyebrow]
 * @param {import('react').ReactNode} [props.children]
 * @param {import('react').ReactNode} [props.footer]
 * @param {'sm' | 'md' | 'lg'} [props.size='md'] drawer width (side sheets)
 * @param {{ current: HTMLElement | null }} [props.initialFocusRef]
 * @param {{ current: HTMLElement | null }} [props.returnFocusRef]
 * @param {boolean} [props.showClose=true]
 * @param {string} [props['aria-label']]
 */
export function Sheet({
  open,
  onOpenChange,
  side = 'right',
  title,
  description,
  eyebrow,
  children,
  footer,
  size = 'md',
  initialFocusRef,
  returnFocusRef,
  showClose = true,
  className,
  bodyClassName,
  'aria-label': ariaLabel,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef(null);
  const dragControls = useDragControls();
  const { reduced, transition } = useReducedMotionSafe();
  const close = () => onOpenChange?.(false);
  const bottom = side === 'bottom';
  if (open && !title && !ariaLabel) throw new Error('Sheet needs a `title` or an `aria-label`.');

  const startDrag = (event) => {
    if (event.button !== 0 || event.target.closest('button, a, input, select, textarea')) return;
    dragControls.start(event);
  };

  const dragProps = bottom
    ? {
        drag: 'y',
        dragControls,
        dragListener: false,
        dragConstraints: { top: 0, bottom: 0 },
        dragElastic: { top: 0, bottom: 0.9 },
        onDragEnd: (_event, info) => {
          const height = panelRef.current?.offsetHeight ?? 0;
          const distance = Math.min(DISMISS_DISTANCE, height * 0.35);
          if (info.offset.y > distance || info.velocity.y > DISMISS_VELOCITY) close();
        },
      }
    : {};

  return (
    <ModalFrame
      open={open}
      onClose={close}
      placement={bottom ? 'bottom' : side === 'left' ? 'left' : 'right'}
      initialFocusRef={initialFocusRef}
      returnFocusRef={returnFocusRef}
      panelRef={panelRef}
      panelMotion={sheetMotion(side, reduced, transition)}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : ariaLabel}
      aria-describedby={description ? descriptionId : undefined}
      className={cx(
        bottom
          ? 'w-full max-h-[88dvh] rounded-t-lg border-t border-line pb-[env(safe-area-inset-bottom)]'
          : cx('h-full w-full max-w-full', SIDE_WIDTHS[size] ?? SIDE_WIDTHS.md, side === 'left' ? 'border-r border-line' : 'border-l border-line'),
        className,
      )}
      {...dragProps}
    >
      <div onPointerDown={bottom ? startDrag : undefined} className={cx(bottom && 'touch-none cursor-grab active:cursor-grabbing')}>
        {bottom ? (
          <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-line-strong" />
          </div>
        ) : null}
        <OverlayHeader
          eyebrow={eyebrow}
          title={title}
          description={description}
          titleId={titleId}
          descriptionId={descriptionId}
          className={cx('border-b border-line px-5 pb-4', bottom ? 'pt-2' : 'pt-5', showClose && 'pr-14')}
        />
      </div>
      <div className={cx('min-h-0 flex-1 overflow-y-auto px-5 py-4 scrollbar-thin', bodyClassName)}>{children}</div>
      {footer ? <OverlayFooter className="px-5">{footer}</OverlayFooter> : null}
      {showClose ? <OverlayClose onClose={close} className={bottom ? 'top-4' : undefined} /> : null}
    </ModalFrame>
  );
}
