import { useRef } from 'react';
import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { OVERLAY_ATTRIBUTE, useDismissableLayer, useFocusTrap, useScrollLock } from '@/hooks';
import { cx } from '../internal/cx.js';
import { useMergedRefs } from '../internal/refs.js';
import { useReducedMotionSafe } from '../motion/useReducedMotionSafe.js';
import { Z_LAYERS } from './layers.js';
import { Portal } from './Portal.jsx';

/**
 * Modal shell shared by Dialog and Sheet: portal, scrim, focus trap, scroll
 * lock, Escape and outside press (top-most layer only), focus return.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose              Escape, scrim press or a close button
 * @param {'center' | 'left' | 'right' | 'bottom'} [props.placement='center']
 * @param {'dialog' | 'alertdialog'} [props.role='dialog']
 * @param {boolean} [props.closeOnOutsidePress=true]
 * @param {boolean} [props.closeOnEscape=true]
 * @param {{ current: HTMLElement | null }} [props.initialFocusRef]
 * @param {{ current: HTMLElement | null }} [props.returnFocusRef] defaults to the element focused before opening
 * @param {object} [props.panelMotion] Framer props replacing the default entrance for the panel
 * @param {string} [props.className] panel classes
 */
export function ModalFrame({ open, ...props }) {
  return <AnimatePresence>{open ? <Portal key="modal-frame"><ModalSurface {...props} /></Portal> : null}</AnimatePresence>;
}

const ALIGNMENT = {
  center: 'items-end justify-center p-3 sm:items-center sm:p-6',
  left: 'items-stretch justify-start',
  right: 'items-stretch justify-end',
  bottom: 'items-end justify-stretch',
};

function ModalSurface({
  onClose,
  placement = 'center',
  role = 'dialog',
  closeOnOutsidePress = true,
  closeOnEscape = true,
  initialFocusRef,
  returnFocusRef,
  panelMotion,
  panelRef,
  className,
  children,
  ...rest
}) {
  const isPresent = useIsPresent();
  const localRef = useRef(null);
  const ref = useMergedRefs(localRef, panelRef);
  const { reduced, transition, distance } = useReducedMotionSafe();

  useScrollLock(isPresent);
  useFocusTrap(localRef, {
    enabled: isPresent,
    initialFocus: initialFocusRef ?? 'first',
    returnFocus: returnFocusRef ?? true,
  });
  useDismissableLayer({
    enabled: isPresent,
    refs: [localRef],
    onEscape: closeOnEscape ? () => onClose?.() : undefined,
    onOutsidePress: closeOnOutsidePress ? () => onClose?.() : undefined,
  });

  const defaultMotion = {
    initial: { opacity: 0, y: distance(12), scale: reduced ? 1 : 0.985 },
    animate: { opacity: 1, y: 0, scale: 1, transition: transition('base') },
    exit: { opacity: 0, y: distance(8), scale: reduced ? 1 : 0.99, transition: transition('fast') },
  };

  return (
    <div
      {...{ [OVERLAY_ATTRIBUTE]: '' }}
      className={cx('fixed inset-0 flex', ALIGNMENT[placement] ?? ALIGNMENT.center)}
      style={{ zIndex: Z_LAYERS.overlay, pointerEvents: isPresent ? undefined : 'none' }}
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: transition('base') }}
        exit={{ opacity: 0, transition: transition('base') }}
      />
      <motion.div
        ref={ref}
        role={role}
        aria-modal="true"
        tabIndex={-1}
        className={cx('relative flex max-h-full flex-col bg-raised text-ink shadow-pop outline-none', className)}
        {...(panelMotion ?? defaultMotion)}
        {...rest}
      >
        {children}
      </motion.div>
    </div>
  );
}
