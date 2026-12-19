import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cx } from '../internal/cx.js';
import { MenuContent } from './MenuContent.jsx';
import { ItemIcon, MENU_ITEM_CLASSES, useMenuItemBehaviour } from './MenuItem.jsx';
import { getMenuItems, useMenuLevel } from './menuContext.js';

const HOVER_OPEN_DELAY = 90;

/**
 * Item that opens a nested menu: hover (after a short delay), click,
 * ArrowRight, Enter or Space. ArrowLeft or Escape closes it and returns focus
 * to this item. Children use the same items API as Menu.
 *
 * @param {object} props
 * @param {import('react').ReactNode} props.label
 * @param {import('react').ReactNode} props.children submenu items
 * @param {import('react').ElementType | import('react').ReactElement} [props.icon]
 * @param {boolean} [props.disabled]
 * @param {string} [props.textValue]
 * @param {boolean} [props.inset]
 */
export function MenuSub({ label, children, icon, disabled = false, textValue, inset = false }) {
  const level = useMenuLevel();
  const triggerRef = useRef(null);
  const subListRef = useRef(null);
  const hoverTimerRef = useRef(0);
  const contentId = useId();
  const [focusIntent, setFocusIntent] = useState('none');
  const name = textValue ?? (typeof label === 'string' ? label : undefined);

  const { itemId, props } = useMenuItemBehaviour({
    disabled,
    // Pointer clicks keep focus on the trigger; keyboard activation is handled below.
    onActivate: () => openWith('none'),
  });
  const open = level.openSubId === itemId;

  function openWith(intent) {
    clearTimeout(hoverTimerRef.current);
    if (open) {
      if (intent === 'first') getMenuItems(subListRef.current)[0]?.focus();
      return;
    }
    setFocusIntent(intent);
    level.openSub(itemId);
  }

  useEffect(() => () => clearTimeout(hoverTimerRef.current), []);
  const closeSelf = useCallback(() => level.closeSub(itemId), [level, itemId]);
  const setSubList = useCallback((node) => {
    subListRef.current = node;
  }, []);

  return (
    <>
      <div
        ref={triggerRef}
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? contentId : undefined}
        data-text-value={name}
        className={cx(MENU_ITEM_CLASSES, 'aria-expanded:bg-ink/6')}
        {...props}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowRight' && event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          if (!disabled) openWith('first');
        }}
        onPointerMove={(event) => {
          props.onPointerMove(event);
          if (disabled || open || event.pointerType === 'touch') return;
          clearTimeout(hoverTimerRef.current);
          hoverTimerRef.current = setTimeout(() => openWith('none'), HOVER_OPEN_DELAY);
        }}
        onPointerLeave={(event) => {
          clearTimeout(hoverTimerRef.current);
          props.onPointerLeave(event);
        }}
      >
        {icon || inset ? <ItemIcon icon={icon} /> : null}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <ChevronRight aria-hidden="true" size={15} strokeWidth={1.75} className="-mr-0.5 shrink-0 text-ink-subtle" />
      </div>
      <MenuContent
        open={open}
        isSub
        id={contentId}
        label={name}
        focusIntent={focusIntent}
        onClose={closeSelf}
        anchorRef={triggerRef}
        insideRefs={[triggerRef]}
        returnFocus={triggerRef}
        side="right"
        align="start"
        offset={4}
        alignOffset={-5}
        listRef={setSubList}
        onPointerEnter={level.cancelPendingClose}
      >
        {children}
      </MenuContent>
    </>
  );
}
