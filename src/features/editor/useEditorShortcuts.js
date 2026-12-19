import { useMemo } from 'react';
import { getLayerCount, useHotkeys } from '@/hooks';
import { BOUND_SHORTCUTS } from './shortcuts.js';

/**
 * Builds useHotkeys bindings from the shortcut table and a command map. In
 * preview mode only the `anyMode` shortcuts (Escape, P, ?, ⌘S) stay live; present
 * mode and open dialogs switch everything off (they own the keyboard then).
 *
 * While any overlay is open (dialog, sheet, menu, popover) the studio keys
 * pause, so a key pressed inside the Export Studio never edits the canvas;
 * only "save now" keeps working.
 *
 * @param {Record<string, () => boolean>} commands  from useEditorCommands
 * @param {'edit'|'preview'|'present'} mode
 * @param {{ isBlocked?: () => boolean }} [options]
 * @returns {Array<{ combo: string, handler: Function, allowInInputs?: boolean }>} the active bindings
 */
export function editorBindings(commands, mode, { isBlocked = () => getLayerCount() > 0 } = {}) {
  return BOUND_SHORTCUTS.filter((s) => typeof commands[s.id] === 'function')
    .filter((s) => mode === 'edit' || s.anyMode)
    .map((s) => ({
      combo: s.combo,
      allowInInputs: s.inInputs === true,
      // Keys the browser would otherwise use (⌘S save page, ⌘E search) stay ours;
      // Escape and Delete are left to the browser when the command does nothing.
      preventDefault: !['escape', 'delete'].includes(s.id),
      handler: (event) => {
        if (s.id !== 'save' && isBlocked()) return;
        const handled = commands[s.id]();
        if (handled && !event.defaultPrevented) event.preventDefault();
      },
    }));
}

/**
 * Registers every studio shortcut (docs/ARCHITECTURE.md §17).
 * @param {Record<string, () => boolean>} commands
 * @param {'edit'|'preview'|'present'} mode
 * @param {{ enabled?: boolean }} [options]
 */
export function useEditorShortcuts(commands, mode, { enabled = true } = {}) {
  const bindings = useMemo(() => editorBindings(commands, mode), [commands, mode]);
  useHotkeys(bindings, { enabled: enabled && mode !== 'present' });
}
