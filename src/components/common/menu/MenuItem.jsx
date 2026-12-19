import { useId } from 'react';
import { Check } from 'lucide-react';
import { Kbd } from '../display/Kbd.jsx';
import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';
import { MENU_ITEM_ATTRIBUTE, useMenuLevel, useMenuRoot } from './menuContext.js';

/*
 * Highlight: a soft ink tint for the item under the pointer or focus; keyboard
 * focus also gets a 1 px inset ring in the focus token, since the tint alone is
 * too faint (about 1.1:1) to show where focus is.
 */
export const MENU_ITEM_CLASSES =
  'relative flex min-h-8 w-full cursor-default select-none items-center gap-2.5 rounded-xs px-2 py-1 text-left text-body text-ink ' +
  'focus:bg-ink/6 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-focus pointer-coarse:min-h-11 ' +
  'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45';

/**
 * Selection event passed to onSelect; call preventDefault() to keep the menu open.
 * @typedef {{ preventDefault: () => void, readonly defaultPrevented: boolean, originalEvent: Event }} MenuSelectEvent
 */
function createSelectEvent(originalEvent) {
  let prevented = false;
  return {
    originalEvent,
    preventDefault() {
      prevented = true;
    },
    get defaultPrevented() {
      return prevented;
    },
  };
}

/**
 * Shared behaviour of every menu row: pointer hover moves focus, Enter/Space
 * and click activate, disabled rows are skipped by keyboard navigation.
 */
export function useMenuItemBehaviour({ disabled, onActivate }) {
  const level = useMenuLevel();
  const itemId = useId();
  return {
    itemId,
    props: {
      tabIndex: -1,
      [MENU_ITEM_ATTRIBUTE]: '',
      'data-disabled': disabled ? '' : undefined,
      'aria-disabled': disabled || undefined,
      onClick(event) {
        if (!disabled) onActivate(event);
      },
      onKeyDown(event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!disabled) onActivate(event);
      },
      onPointerMove(event) {
        if (event.pointerType === 'touch') return;
        level.onItemHover(itemId);
        if (!disabled && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
      },
      onPointerLeave(event) {
        if (event.pointerType !== 'touch' && document.activeElement === event.currentTarget) level.focusList();
      },
    },
  };
}

/**
 * Menu command.
 * @param {object} props
 * @param {import('react').ReactNode} props.children
 * @param {(event: MenuSelectEvent) => void} [props.onSelect]
 * @param {import('react').ElementType | import('react').ReactElement} [props.icon]
 * @param {string} [props.shortcut]   shown as a key cap, e.g. 'mod+d'
 * @param {string} [props.description] second line in muted text
 * @param {'default' | 'danger'} [props.tone='default']
 * @param {boolean} [props.disabled]
 * @param {string} [props.textValue]  typeahead text when children are not plain text
 * @param {boolean} [props.closeOnSelect=true]
 * @param {boolean} [props.inset] reserve the icon slot (align with checkbox rows)
 */
export function MenuItem({
  children,
  onSelect,
  icon,
  shortcut,
  description,
  tone = 'default',
  disabled = false,
  textValue,
  closeOnSelect = true,
  inset = false,
  className,
}) {
  const root = useMenuRoot();
  const { props } = useMenuItemBehaviour({
    disabled,
    onActivate(event) {
      const selectEvent = createSelectEvent(event);
      onSelect?.(selectEvent);
      if (closeOnSelect && !selectEvent.defaultPrevented) root.close();
    },
  });
  const danger = tone === 'danger';

  return (
    <div
      role="menuitem"
      data-text-value={textValue}
      className={cx(MENU_ITEM_CLASSES, danger && 'text-danger focus:bg-danger-soft', className)}
      {...props}
    >
      {icon || inset ? <ItemIcon icon={icon} className={danger ? 'text-danger' : undefined} /> : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{children}</span>
        {description ? <span className="truncate text-label text-ink-subtle">{description}</span> : null}
      </span>
      {shortcut ? <Kbd combo={shortcut} tone="subtle" className="ml-3 px-0" /> : null}
    </div>
  );
}

/**
 * Toggle row (role menuitemcheckbox). Keeps the menu open by default so
 * several options can be flipped in a row.
 * @param {object} props
 * @param {boolean} props.checked
 * @param {(checked: boolean) => void} props.onCheckedChange
 * @param {import('react').ReactNode} props.children
 * @param {string} [props.shortcut]
 * @param {boolean} [props.disabled]
 * @param {string} [props.textValue]
 * @param {boolean} [props.closeOnSelect=false]
 */
export function MenuCheckboxItem({ checked, onCheckedChange, children, shortcut, disabled = false, textValue, closeOnSelect = false, className }) {
  const root = useMenuRoot();
  const { props } = useMenuItemBehaviour({
    disabled,
    onActivate() {
      onCheckedChange?.(!checked);
      if (closeOnSelect) root.close();
    },
  });
  return (
    <div role="menuitemcheckbox" aria-checked={Boolean(checked)} data-text-value={textValue} className={cx(MENU_ITEM_CLASSES, className)} {...props}>
      <span className="flex size-4 shrink-0 items-center justify-center text-primary-text" aria-hidden="true">
        {checked ? <Check size={15} strokeWidth={2.25} /> : null}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut ? <Kbd combo={shortcut} tone="subtle" className="ml-3 px-0" /> : null}
    </div>
  );
}

/** Fixed-width icon slot so labels line up whether or not a row has an icon. */
export function ItemIcon({ icon, className }) {
  return (
    <span className={cx('flex size-4 shrink-0 items-center justify-center text-ink-muted', className)} aria-hidden="true">
      {renderIcon(icon, { size: 16 })}
    </span>
  );
}
