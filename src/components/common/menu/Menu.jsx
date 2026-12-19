import { cloneElement, useCallback, useId, useMemo, useRef, useState } from 'react';
import { useControllableState } from '@/hooks';
import { composeHandlers, getElementRef, useMergedRefs } from '../internal/refs.js';
import { MenuContent } from './MenuContent.jsx';
import { MenuRootContext } from './menuContext.js';

/**
 * Dropdown menu opened from a trigger element.
 *
 * ```jsx
 * <Menu label="Arrange" trigger={<IconButton icon={Layers} label="Arrange" />}>
 *   <MenuLabel>Order</MenuLabel>
 *   <MenuItem icon={BringToFront} shortcut="mod+shift+]" onSelect={toFront}>Bring to front</MenuItem>
 *   <MenuCheckboxItem checked={snap} onCheckedChange={setSnap}>Snap to grid</MenuCheckboxItem>
 *   <MenuSeparator />
 *   <MenuSub label="Align"> … </MenuSub>
 * </Menu>
 * ```
 * Keyboard: Enter/Space/ArrowDown open on the first item, ArrowUp on the last;
 * arrows move, typeahead jumps, Escape closes and returns focus to the trigger.
 *
 * @param {object} props
 * @param {import('react').ReactElement} props.trigger
 * @param {import('react').ReactNode} props.children
 * @param {string} [props.label] accessible name of the menu (defaults to the trigger's name)
 * @param {boolean} [props.open]
 * @param {boolean} [props.defaultOpen=false]
 * @param {(open: boolean) => void} [props.onOpenChange]
 * @param {'top' | 'bottom' | 'left' | 'right'} [props.side='bottom']
 * @param {'start' | 'center' | 'end'} [props.align='start']
 * @param {number} [props.offset=6]
 * @param {string} [props.className] panel classes
 */
export function Menu({
  trigger,
  children,
  label,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = 'bottom',
  align = 'start',
  offset = 6,
  className,
}) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [focusIntent, setFocusIntent] = useState('content');
  const triggerRef = useRef(null);
  const triggerId = useId();
  const menuId = useId();
  const mergedTriggerRef = useMergedRefs(triggerRef, getElementRef(trigger));

  const close = useCallback(() => setOpen(false), [setOpen]);
  const root = useMemo(() => ({ close, rootId: menuId }), [close, menuId]);
  const openWith = (intent) => {
    setFocusIntent(intent);
    setOpen(true);
  };

  const triggerElement = cloneElement(trigger, {
    ref: mergedTriggerRef,
    id: trigger.props.id ?? triggerId,
    'aria-haspopup': 'menu',
    'aria-expanded': Boolean(open),
    'aria-controls': open ? menuId : undefined,
    onClick: composeHandlers(trigger.props.onClick, (event) => {
      if (open) close();
      // detail 0 = activated from the keyboard (Enter / Space).
      else openWith(event.detail === 0 ? 'first' : 'content');
    }),
    onKeyDown: composeHandlers(trigger.props.onKeyDown, (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        openWith(event.key === 'ArrowDown' ? 'first' : 'last');
      }
    }),
  });

  return (
    <MenuRootContext.Provider value={root}>
      {triggerElement}
      <MenuContent
        open={Boolean(open)}
        id={menuId}
        label={label}
        labelledBy={trigger.props.id ?? triggerId}
        focusIntent={focusIntent}
        onClose={close}
        anchorRef={triggerRef}
        insideRefs={[triggerRef]}
        returnFocus={triggerRef}
        side={side}
        align={align}
        offset={offset}
        className={className}
      >
        {children}
      </MenuContent>
    </MenuRootContext.Provider>
  );
}
