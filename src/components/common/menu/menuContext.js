import { createContext, useContext } from 'react';

/**
 * Root of a menu tree (Menu or ContextMenu).
 * @typedef {{ close: () => void, rootId: string }} MenuRoot
 */
export const MenuRootContext = createContext(/** @type {MenuRoot | null} */ (null));

/**
 * One level of a menu (the root list or a submenu).
 * @typedef {object} MenuLevel
 * @property {string | null} openSubId          submenu currently open on this level
 * @property {(id: string) => void} openSub
 * @property {(id?: string) => void} closeSub   close a specific (or any) submenu
 * @property {(itemId: string) => void} onItemHover    pointer reached an item of this level
 * @property {() => void} cancelPendingClose     pointer reached the open submenu
 * @property {boolean} isSub
 * @property {() => void} closeLevel             close this level (submenus) or the whole menu (root)
 */
export const MenuLevelContext = createContext(/** @type {MenuLevel | null} */ (null));

/** Attribute on every navigable item of a menu level. */
export const MENU_ITEM_ATTRIBUTE = 'data-menu-item';

/** @returns {MenuRoot} */
export function useMenuRoot() {
  const root = useContext(MenuRootContext);
  if (!root) throw new Error('Menu items must be rendered inside <Menu> or <ContextMenu>.');
  return root;
}

/** @returns {MenuLevel} */
export function useMenuLevel() {
  const level = useContext(MenuLevelContext);
  if (!level) throw new Error('Menu items must be rendered inside <Menu> or <ContextMenu>.');
  return level;
}

/** Navigable (enabled) items of one menu level, in order. */
export function getMenuItems(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(`[${MENU_ITEM_ATTRIBUTE}]:not([data-disabled])`));
}

/** Text used by typeahead for an item. */
export function getItemText(item) {
  return item.getAttribute('data-text-value') ?? item.textContent ?? '';
}
