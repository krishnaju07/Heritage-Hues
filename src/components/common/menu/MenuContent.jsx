import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../internal/cx.js';
import { findTypeaheadMatch, isPrintableKey, useTypeahead } from '../internal/typeahead.js';
import { FloatingPanel } from '../overlays/FloatingPanel.jsx';
import { MenuLevelContext, getItemText, getMenuItems, useMenuRoot } from './menuContext.js';

/** Pointer travelling from a submenu trigger to its submenu may cross other items. */
const SUBMENU_CLOSE_DELAY = 220;
const preventDefault = (event) => event.preventDefault();

/**
 * One menu level in a floating panel (root list or submenu).
 * Roving focus over items, Home/End, typeahead, Tab closes everything,
 * ArrowLeft closes a submenu. Escape and outside presses arrive through the
 * layer stack.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {'first' | 'last' | 'content' | 'none'} [props.focusIntent='content']
 * @param {boolean} [props.isSub=false]
 * @param {() => void} props.onClose           close this level
 * @param {string} [props.label]               accessible name (or labelledBy)
 * @param {string} [props.labelledBy]
 * @param {(node: HTMLElement | null) => void} [props.listRef]
 */
export function MenuContent({
  open,
  children,
  focusIntent = 'content',
  isSub = false,
  onClose,
  label,
  labelledBy,
  id,
  className,
  listRef,
  ...panelProps
}) {
  const root = useMenuRoot();
  const focusTarget = useCallback(
    (container) => {
      const list = container.querySelector('[role="menu"]');
      const items = getMenuItems(list);
      if (focusIntent === 'first') return items[0] ?? list;
      if (focusIntent === 'last') return items[items.length - 1] ?? list;
      return list;
    },
    [focusIntent],
  );

  const onDismiss = (reason, event) => {
    if (!isSub || reason === 'escape') {
      (isSub ? onClose : root.close)();
      return;
    }
    // Outside a submenu but still inside its menu tree: only the submenu closes.
    const target = event?.target instanceof Element ? event.target : null;
    if (target?.closest(`[data-menu-root="${root.rootId}"]`)) onClose();
    else root.close();
  };

  return (
    <FloatingPanel
      open={open}
      initialFocus={focusIntent === 'none' ? 'none' : focusTarget}
      onDismiss={onDismiss}
      data-menu-root={root.rootId}
      onContextMenu={preventDefault}
      className={cx('flex max-h-[min(30rem,var(--available-height))] min-w-48 max-w-72 flex-col p-1', className)}
      {...panelProps}
    >
      <MenuList id={id} label={label} labelledBy={labelledBy} isSub={isSub} onClose={onClose} listRef={listRef}>
        {children}
      </MenuList>
    </FloatingPanel>
  );
}

function MenuList({ id, label, labelledBy, isSub, onClose, listRef, children }) {
  const root = useMenuRoot();
  const localRef = useRef(null);
  const [openSubId, setOpenSubId] = useState(null);
  const closeTimerRef = useRef(0);
  const typeahead = useTypeahead();

  useEffect(() => () => clearTimeout(closeTimerRef.current), []);

  const setRefs = useCallback(
    (node) => {
      localRef.current = node;
      listRef?.(node);
    },
    [listRef],
  );

  const level = useMemo(
    () => ({
      openSubId,
      isSub,
      openSub(subId) {
        clearTimeout(closeTimerRef.current);
        setOpenSubId(subId);
      },
      closeSub(subId) {
        clearTimeout(closeTimerRef.current);
        setOpenSubId((current) => (subId === undefined || current === subId ? null : current));
      },
      onItemHover(itemId) {
        if (!openSubId || openSubId === itemId) return;
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = setTimeout(() => setOpenSubId(null), SUBMENU_CLOSE_DELAY);
      },
      cancelPendingClose() {
        clearTimeout(closeTimerRef.current);
      },
      focusList() {
        localRef.current?.focus({ preventScroll: true });
      },
      closeLevel: onClose,
    }),
    [openSubId, isSub, onClose],
  );

  const onKeyDown = (event) => {
    // Submenu events bubble here through the React tree; only handle our own.
    if (event.defaultPrevented || !event.currentTarget.contains(event.target)) return;
    const items = getMenuItems(localRef.current);
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement);
    const focusAt = (next) => {
      event.preventDefault();
      items[(next + items.length) % items.length]?.focus();
    };
    switch (event.key) {
      case 'ArrowDown':
        focusAt(index + 1);
        break;
      case 'ArrowUp':
        focusAt(index < 0 ? items.length - 1 : index - 1);
        break;
      case 'Home':
      case 'PageUp':
        focusAt(0);
        break;
      case 'End':
      case 'PageDown':
        focusAt(items.length - 1);
        break;
      case 'Tab':
        event.preventDefault();
        root.close();
        break;
      case 'ArrowLeft':
        if (isSub) {
          event.preventDefault();
          onClose();
        }
        break;
      default:
        if (isPrintableKey(event)) {
          const match = findTypeaheadMatch(items.map(getItemText), typeahead(event.key), index);
          if (match >= 0) {
            event.preventDefault();
            items[match].focus();
          }
        }
    }
  };

  return (
    <MenuLevelContext.Provider value={level}>
      <div
        ref={setRefs}
        id={id}
        role="menu"
        aria-orientation="vertical"
        aria-label={label}
        aria-labelledby={label ? undefined : labelledBy}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="min-h-0 overflow-y-auto outline-none scrollbar-thin"
      >
        {children}
      </div>
    </MenuLevelContext.Provider>
  );
}
