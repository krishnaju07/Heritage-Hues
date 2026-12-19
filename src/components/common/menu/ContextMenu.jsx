import { cloneElement, useCallback, useId, useMemo, useRef, useState } from 'react';
import { composeHandlers, getElementRef, useMergedRefs } from '../internal/refs.js';
import { MenuContent } from './MenuContent.jsx';
import { MenuRootContext } from './menuContext.js';

/** Keyboard-opened menus also receive a native contextmenu event; ignore it for this long. */
const KEYBOARD_ECHO_MS = 400;

function pointRect(x, y) {
  return { x, y, left: x, top: y, right: x, bottom: y, width: 0, height: 0 };
}

/** Where a keyboard-opened menu appears: under small targets, centred on large areas. */
function keyboardAnchor(element) {
  const rect = element.getBoundingClientRect();
  const large = rect.width > 240 || rect.height > 160;
  return large
    ? pointRect(rect.left + rect.width / 2, rect.top + rect.height / 2)
    : pointRect(rect.left + Math.min(12, rect.width / 2), rect.bottom);
}

/**
 * Right-click menu for an area. Opens at the pointer on right click (or long
 * press where the browser fires contextmenu), and from the keyboard with
 * Shift+F10 or the ContextMenu key while focus is inside the trigger. Items
 * use the same API as Menu.
 *
 * ```jsx
 * <ContextMenu label="Motif" trigger={<div tabIndex={0}>…</div>} onOpenChange={(open, e) => open && selectUnder(e)}>
 *   <MenuItem shortcut="mod+d" onSelect={duplicate}>Duplicate</MenuItem>
 * </ContextMenu>
 * ```
 *
 * @param {object} props
 * @param {import('react').ReactElement} props.trigger the area (should be focusable for keyboard users)
 * @param {import('react').ReactNode} props.children
 * @param {string} [props.label='Context menu']
 * @param {(open: boolean, event?: Event) => void} [props.onOpenChange] runs before the menu renders (update selection here)
 * @param {boolean} [props.disabled]
 * @param {string} [props.className]
 */
export function ContextMenu({ trigger, children, label = 'Context menu', onOpenChange, disabled = false, className }) {
  const [state, setState] = useState({ open: false, intent: 'content', key: 0 });
  const triggerRef = useRef(null);
  const anchorRef = useRef(null);
  const restoreRef = useRef(null);
  const keyboardAtRef = useRef(-Infinity);
  const menuId = useId();
  const mergedTriggerRef = useMergedRefs(triggerRef, getElementRef(trigger));

  const close = useCallback(() => {
    setState((current) => (current.open ? { ...current, open: false } : current));
    onOpenChange?.(false);
  }, [onOpenChange]);
  const root = useMemo(() => ({ close, rootId: menuId }), [close, menuId]);

  const openAt = (rect, intent, event) => {
    const active = document.activeElement;
    restoreRef.current = active instanceof HTMLElement && active !== document.body ? active : triggerRef.current;
    anchorRef.current = { getBoundingClientRect: () => rect };
    onOpenChange?.(true, event);
    setState((current) => ({ open: true, intent, key: current.key + 1 }));
  };

  const triggerElement = cloneElement(trigger, {
    ref: mergedTriggerRef,
    'aria-haspopup': 'menu',
    onContextMenu: composeHandlers(trigger.props.onContextMenu, (event) => {
      if (disabled) return;
      event.preventDefault();
      if (performance.now() - keyboardAtRef.current < KEYBOARD_ECHO_MS) return;
      openAt(pointRect(event.clientX, event.clientY), 'content', event);
    }),
    onKeyDown: composeHandlers(trigger.props.onKeyDown, (event) => {
      if (disabled) return;
      const isMenuKey = event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');
      if (!isMenuKey) return;
      event.preventDefault();
      keyboardAtRef.current = performance.now();
      const focused = event.target instanceof Element ? event.target : triggerRef.current;
      openAt(keyboardAnchor(focused), 'first', event);
    }),
  });

  return (
    <MenuRootContext.Provider value={root}>
      {triggerElement}
      <MenuContent
        open={state.open}
        id={menuId}
        label={label}
        focusIntent={state.intent}
        onClose={close}
        anchorRef={anchorRef}
        returnFocus={restoreRef}
        positionKey={state.key}
        side="bottom"
        align="start"
        offset={2}
        className={className}
      >
        {children}
      </MenuContent>
    </MenuRootContext.Provider>
  );
}
