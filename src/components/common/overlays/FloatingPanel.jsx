import { useRef } from 'react';
import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { OVERLAY_ATTRIBUTE, useDismissableLayer, useFocusTrap } from '@/hooks';
import { cx } from '../internal/cx.js';
import { useMergedRefs } from '../internal/refs.js';
import { useReducedMotionSafe } from '../motion/useReducedMotionSafe.js';
import { Z_LAYERS } from './layers.js';
import { Portal } from './Portal.jsx';
import { useAnchoredPosition } from './useAnchoredPosition.js';

const NO_REFS = [];

/**
 * Anchored, animated, dismissable overlay surface shared by Popover, Menu,
 * ContextMenu and Select. Renders in a portal; Escape / outside presses reach
 * it only when it is the top-most layer.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {{ current: Element | { getBoundingClientRect(): DOMRect } | null }} props.anchorRef
 * @param {(reason: 'escape' | 'outside', event: Event) => void} [props.onDismiss]
 * @param {Array<{ current: Element | null }>} [props.insideRefs] presses here do not dismiss (the trigger)
 * @param {import('@/hooks/useFocusTrap.js').InitialFocus} [props.initialFocus='first']
 * @param {boolean | { current: HTMLElement | null }} [props.returnFocus=true]
 * @param {boolean} [props.trapFocus=false] cycle Tab inside the panel
 * @param {boolean} [props.closeOnOutsidePress=true]
 * @param {'top' | 'bottom' | 'left' | 'right'} [props.side='bottom']
 * @param {'start' | 'center' | 'end'} [props.align='start']
 * @param {number} [props.offset=6]
 * @param {number} [props.alignOffset=0]
 * @param {boolean} [props.matchAnchorWidth=false]
 * @param {unknown} [props.positionKey]
 * @param {{ current: HTMLElement | null } | ((node: HTMLElement | null) => void)} [props.panelRef]
 */
export function FloatingPanel({ open, ...props }) {
  return <AnimatePresence>{open ? <Portal key="floating-panel"><FloatingSurface {...props} /></Portal> : null}</AnimatePresence>;
}

function FloatingSurface({
  anchorRef,
  onDismiss,
  insideRefs = NO_REFS,
  initialFocus = 'first',
  returnFocus = true,
  trapFocus = false,
  closeOnOutsidePress = true,
  side = 'bottom',
  align = 'start',
  offset = 6,
  alignOffset = 0,
  matchAnchorWidth = false,
  positionKey,
  panelRef,
  className,
  style,
  children,
  ...rest
}) {
  const isPresent = useIsPresent();
  const localRef = useRef(null);
  const ref = useMergedRefs(localRef, panelRef);
  const { reduced, transition, distance } = useReducedMotionSafe();
  const position = useAnchoredPosition({
    open: true,
    anchorRef,
    floatingRef: localRef,
    side,
    align,
    offset,
    alignOffset,
    matchAnchorWidth,
    positionKey,
  });

  useDismissableLayer({
    enabled: isPresent,
    refs: [localRef, ...insideRefs],
    onEscape: (event) => onDismiss?.('escape', event),
    onOutsidePress: closeOnOutsidePress ? (event) => onDismiss?.('outside', event) : undefined,
  });

  // Enabled once measured: a visibility-hidden element cannot take focus.
  useFocusTrap(localRef, {
    enabled: isPresent && position.isPositioned,
    initialFocus,
    returnFocus,
    trapTab: trapFocus,
    guardFocus: false,
  });

  const placedSide = position.placement?.side ?? side;
  const nudge = distance(4);
  const enterFrom = {
    top: { y: nudge },
    bottom: { y: -nudge },
    left: { x: nudge },
    right: { x: -nudge },
  }[placedSide];

  return (
    <motion.div
      ref={ref}
      tabIndex={-1}
      {...{ [OVERLAY_ATTRIBUTE]: '' }}
      data-side={placedSide}
      initial={{ opacity: 0, scale: reduced ? 1 : 0.97, ...enterFrom }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.98, transition: transition('fast') }}
      transition={transition('base')}
      style={{ ...position.style, zIndex: Z_LAYERS.overlay, pointerEvents: isPresent ? undefined : 'none', ...style }}
      className={cx(
        'rounded-md border border-line bg-raised text-ink shadow-pop outline-none',
        className,
      )}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
