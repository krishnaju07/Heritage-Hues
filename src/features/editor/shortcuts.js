import { formatHotkey, formatHotkeyParts } from '@/hooks';

/*
 * Studio keyboard shortcuts (docs/ARCHITECTURE.md §17). One table drives both
 * the key bindings and the "?" help dialog, so they can never disagree.
 * `combo` uses the useHotkeys syntax: alternatives separated by commas, and
 * 'mod' is ⌘ on Apple platforms and Ctrl elsewhere.
 */

export const SHORTCUT_GROUPS = Object.freeze([
  { id: 'edit', label: 'Edit' },
  { id: 'arrange', label: 'Arrange motifs' },
  { id: 'tools', label: 'Tools' },
  { id: 'view', label: 'View' },
  { id: 'file', label: 'Keep & save' },
]);

/**
 * @typedef {object} ShortcutDef
 * @property {string} id          command id handled by useEditorCommands
 * @property {string} label
 * @property {string} group       SHORTCUT_GROUPS id
 * @property {string} combo       useHotkeys combo(s); the first alternative is shown in help
 * @property {boolean} [canvas]   handled by the design canvas itself (listed in help only)
 * @property {string[]} [display] key labels for help when the combo alone would mislead
 * @property {boolean} [anyMode]  stays active outside edit mode (preview)
 * @property {boolean} [inInputs] also fires while typing in a field
 */

/** @type {readonly ShortcutDef[]} */
export const SHORTCUTS = Object.freeze([
  { id: 'undo', label: 'Undo', group: 'edit', combo: 'mod+z' },
  { id: 'redo', label: 'Redo', group: 'edit', combo: 'mod+shift+z, ctrl+y' },
  { id: 'duplicate', label: 'Duplicate selected motifs', group: 'edit', combo: 'mod+d' },
  { id: 'delete', label: 'Delete selected motifs', group: 'edit', combo: 'delete, backspace' },
  { id: 'copy', label: 'Copy motifs or region style', group: 'edit', combo: 'mod+c' },
  { id: 'paste', label: 'Paste', group: 'edit', combo: 'mod+v' },
  { id: 'selectAll', label: 'Select all motifs', group: 'edit', combo: 'mod+a' },
  {
    id: 'escape',
    label: 'Clear selection / exit mode',
    group: 'edit',
    combo: 'escape',
    anyMode: true,
  },

  { id: 'group', label: 'Group', group: 'arrange', combo: 'mod+g' },
  { id: 'ungroup', label: 'Ungroup', group: 'arrange', combo: 'mod+shift+g' },
  { id: 'bringForward', label: 'Bring forward', group: 'arrange', combo: 'mod+]' },
  { id: 'sendBackward', label: 'Send backward', group: 'arrange', combo: 'mod+[' },
  { id: 'bringToFront', label: 'Bring to front', group: 'arrange', combo: 'mod+shift+]' },
  { id: 'sendToBack', label: 'Send to back', group: 'arrange', combo: 'mod+shift+[' },
  { id: 'lock', label: 'Lock / unlock', group: 'arrange', combo: 'mod+l' },
  {
    id: 'nudge',
    label: 'Nudge 1 unit (hold Shift for 10)',
    group: 'arrange',
    combo: 'up',
    canvas: true,
    display: ['←', '↑', '→', '↓'],
  },

  { id: 'toolSelect', label: 'Select tool', group: 'tools', combo: 'v' },
  { id: 'toolHand', label: 'Hand tool', group: 'tools', combo: 'h' },
  { id: 'panHold', label: 'Pan while held', group: 'tools', combo: 'space', canvas: true },
  { id: 'loupe', label: 'Detail loupe', group: 'tools', combo: 'l' },
  { id: 'grid', label: 'Grid', group: 'tools', combo: 'g' },

  { id: 'flipView', label: 'Flip front / back', group: 'view', combo: 'f' },
  { id: 'zoomFit', label: 'Fit to screen', group: 'view', combo: 'mod+0' },
  { id: 'zoomIn', label: 'Zoom in', group: 'view', combo: 'mod+=, mod+plus' },
  { id: 'zoomOut', label: 'Zoom out', group: 'view', combo: 'mod+-' },
  { id: 'preview', label: 'Preview without chrome', group: 'view', combo: 'p', anyMode: true },
  { id: 'compare', label: 'Compare with the original', group: 'view', combo: '\\' },

  { id: 'export', label: 'Keep & export', group: 'file', combo: 'mod+e', inInputs: true },
  // Live in preview too, so ⌘S never falls through to the browser's "Save page".
  {
    id: 'save',
    label: 'Save now',
    group: 'file',
    combo: 'mod+s',
    inInputs: true,
    anyMode: true,
  },
  { id: 'shortcuts', label: 'Keyboard shortcuts', group: 'file', combo: '?', anyMode: true },
]);

/** Shortcuts the editor binds itself (the canvas handles the rest). */
export const BOUND_SHORTCUTS = Object.freeze(SHORTCUTS.filter((s) => !s.canvas));

/**
 * Key labels for the help dialog, e.g. ['⌘', 'Z'] or ['Ctrl', 'Z'].
 * @param {ShortcutDef} shortcut
 * @param {{ apple?: boolean }} [options]
 */
export function shortcutKeys(shortcut, options) {
  return shortcut.display ?? formatHotkeyParts(shortcut.combo, options);
}

/** Shortcuts grouped for the help dialog, in SHORTCUT_GROUPS order. */
export function groupShortcuts(shortcuts = SHORTCUTS) {
  return SHORTCUT_GROUPS.map((group) => ({
    ...group,
    items: shortcuts.filter((s) => s.group === group.id),
  })).filter((group) => group.items.length > 0);
}

/**
 * Tooltip hint for a command: '⌘Z' on Apple platforms, 'Ctrl+Z' elsewhere; '' if unbound.
 * @param {string} id
 * @param {{ apple?: boolean }} [options]
 */
export function shortcutFor(id, options) {
  const def = SHORTCUTS.find((s) => s.id === id);
  return def ? formatHotkey(def.combo, options) : '';
}

/**
 * The useHotkeys combo of a command, for IconButton `shortcut` props (they
 * format it per platform and expose it through aria-keyshortcuts).
 * @param {string} id
 * @returns {string|undefined}
 */
export function comboFor(id) {
  return SHORTCUTS.find((s) => s.id === id)?.combo;
}
