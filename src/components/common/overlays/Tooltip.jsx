import { Children, cloneElement, useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEventListener } from '@/hooks';
import { Kbd } from '../display/Kbd.jsx';
import { cx } from '../internal/cx.js';
import { composeHandlers, getElementRef, joinIds, useMergedRefs } from '../internal/refs.js';
import { useReducedMotionSafe } from '../motion/useReducedMotionSafe.js';
import { Z_LAYERS } from './layers.js';
import { Portal } from './Portal.jsx';
import { useTooltipGroup } from './TooltipProvider.jsx';
import { useAnchoredPosition } from './useAnchoredPosition.js';

function isFocusVisible(element) {
  try {
    return element.matches(':focus-visible');
  } catch {
    // Engines without :focus-visible: treat every focus as keyboard focus.
    return true;
  }
}

/**
 * Short label shown on hover (after the provider delay) and on keyboard
 * focus; Escape or pressing the trigger hides it. Wraps exactly one element
 * that accepts a ref and pointer/focus handlers. Never shown for touch.
 *
 * Native `disabled` buttons fire no pointer events, so prefer aria-disabled
 * (IconButton does) when a disabled control still needs its tooltip.
 *
 * @param {object} props
 * @param {import('react').ReactNode} props.content
 * @param {string} [props.shortcut]   combo shown as a key cap ('mod+z')
 * @param {'top' | 'bottom' | 'left' | 'right'} [props.side='top']
 * @param {'start' | 'center' | 'end'} [props.align='center']
 * @param {number} [props.delay]      overrides the provider delay
 * @param {boolean} [props.describe=true] link via aria-describedby (off when the label already names the trigger)
 * @param {boolean} [props.disabled]
 * @param {import('react').ReactElement} props.children
 */
export function Tooltip({ content, shortcut, side = 'top', align = 'center', delay, describe = true, disabled = false, children }) {
  const child = Children.only(children);
  const group = useTooltipGroup();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const timerRef = useRef(0);
  const tooltipId = useId();
  const hasContent = content !== null && content !== undefined && content !== false && content !== '';
  const ref = useMergedRefs(triggerRef, getElementRef(child));

  const close = useCallback(() => {
    clearTimeout(timerRef.current);
    setOpen(false);
  }, []);

  const show = (immediate) => {
    clearTimeout(timerRef.current);
    if (disabled || !hasContent) return;
    if (immediate || group.isWarm()) setOpen(true);
    else timerRef.current = setTimeout(() => setOpen(true), delay ?? group.delay);
  };

  useEffect(() => {
    if (!open) return undefined;
    group.claim(close);
    return () => group.release(close);
  }, [open, group, close]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEventListener(open ? document : null, 'keydown', (event) => {
    if (event.key === 'Escape') close();
  });

  const props = child.props;
  const trigger = cloneElement(child, {
    ref,
    onPointerEnter: composeHandlers(props.onPointerEnter, (event) => {
      if (event.pointerType !== 'touch') show(false);
    }),
    onPointerLeave: composeHandlers(props.onPointerLeave, close),
    onPointerDown: composeHandlers(props.onPointerDown, close),
    onFocus: composeHandlers(props.onFocus, (event) => {
      if (isFocusVisible(event.currentTarget)) show(true);
    }),
    onBlur: composeHandlers(props.onBlur, close),
    'aria-describedby': describe && open && hasContent ? joinIds(props['aria-describedby'], tooltipId) : props['aria-describedby'],
  });

  return (
    <>
      {trigger}
      <AnimatePresence>
        {open && hasContent && !disabled ? (
          <Portal key="tooltip">
            <TooltipBubble id={tooltipId} anchorRef={triggerRef} side={side} align={align} shortcut={shortcut}>
              {content}
            </TooltipBubble>
          </Portal>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function TooltipBubble({ id, anchorRef, side, align, shortcut, children }) {
  const bubbleRef = useRef(null);
  const { transition, distance } = useReducedMotionSafe();
  const { style, placement } = useAnchoredPosition({ open: true, anchorRef, floatingRef: bubbleRef, side, align, offset: 8, padding: 6 });
  const placed = placement?.side ?? side;
  const axis = placed === 'top' || placed === 'bottom' ? 'y' : 'x';
  const direction = placed === 'top' || placed === 'left' ? 1 : -1;

  return (
    <motion.div
      ref={bubbleRef}
      id={id}
      role="tooltip"
      initial={{ opacity: 0, [axis]: distance(3) * direction }}
      animate={{ opacity: 1, [axis]: 0, transition: transition('fast') }}
      exit={{ opacity: 0, transition: transition('fast', { duration: 0.1 }) }}
      style={{ ...style, zIndex: Z_LAYERS.tooltip, pointerEvents: 'none' }}
      className={cx(
        'flex max-w-64 items-center gap-2 rounded-xs bg-ink px-2 py-1 text-label font-medium text-ink-inverse shadow-float',
      )}
    >
      <span className="min-w-0">{children}</span>
      {shortcut ? <Kbd combo={shortcut} tone="inverse" /> : null}
    </motion.div>
  );
}
