import { cloneElement, useCallback, useId, useRef } from 'react';
import { useControllableState } from '@/hooks';
import { cx } from '../internal/cx.js';
import { composeHandlers, getElementRef, useMergedRefs } from '../internal/refs.js';
import { FloatingPanel } from './FloatingPanel.jsx';

/**
 * Anchored panel opened by a trigger element (colour picker, quick settings).
 * Focus moves into the panel and cycles inside it; Escape, a press outside or
 * `close()` dismisses it and focus returns to the trigger.
 *
 * ```jsx
 * <Popover label="Stage colour" trigger={<Button>Stage</Button>}>
 *   {({ close }) => <StageOptions onDone={close} />}
 * </Popover>
 * ```
 *
 * @param {object} props
 * @param {import('react').ReactElement} [props.trigger] element that toggles the popover (gets aria-expanded)
 * @param {{ current: Element | null }} [props.anchorRef] position against this instead of the trigger
 * @param {import('react').ReactNode | ((api: { close: () => void }) => import('react').ReactNode)} props.children
 * @param {string} [props.label]  accessible name of the panel (or use aria-labelledby)
 * @param {boolean} [props.open]  controlled
 * @param {boolean} [props.defaultOpen=false]
 * @param {(open: boolean) => void} [props.onOpenChange]
 * @param {'top' | 'bottom' | 'left' | 'right'} [props.side='bottom']
 * @param {'start' | 'center' | 'end'} [props.align='start']
 * @param {number} [props.offset=8]
 * @param {import('@/hooks/useFocusTrap.js').InitialFocus} [props.initialFocus='first']
 * @param {string} [props.className] panel classes (padding defaults to 12 px)
 */
export function Popover({
  trigger,
  anchorRef,
  children,
  label,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = 'bottom',
  align = 'start',
  offset = 8,
  initialFocus = 'first',
  className,
  ...panelProps
}) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const triggerRef = useRef(null);
  const panelId = useId();
  const mergedTriggerRef = useMergedRefs(triggerRef, trigger ? getElementRef(trigger) : null);
  const close = useCallback(() => setOpen(false), [setOpen]);

  const triggerElement = trigger
    ? cloneElement(trigger, {
        ref: mergedTriggerRef,
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-controls': open ? panelId : undefined,
        onClick: composeHandlers(trigger.props.onClick, () => setOpen((value) => !value)),
      })
    : null;

  return (
    <>
      {triggerElement}
      <FloatingPanel
        open={Boolean(open)}
        id={panelId}
        role="dialog"
        aria-label={label}
        anchorRef={anchorRef ?? triggerRef}
        insideRefs={[triggerRef]}
        onDismiss={close}
        returnFocus={trigger ? triggerRef : true}
        initialFocus={initialFocus}
        trapFocus
        side={side}
        align={align}
        offset={offset}
        className={cx('p-3', className)}
        {...panelProps}
      >
        {typeof children === 'function' ? children({ close }) : children}
      </FloatingPanel>
    </>
  );
}
