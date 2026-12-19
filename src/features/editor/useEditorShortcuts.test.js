import { describe, expect, it, vi } from 'vitest';
import { BOUND_SHORTCUTS } from './shortcuts.js';
import { editorBindings } from './useEditorShortcuts.js';

const commandsFor = (result = true) =>
  Object.fromEntries(BOUND_SHORTCUTS.map((s) => [s.id, vi.fn(() => result)]));

describe('editorBindings', () => {
  it('binds every editor shortcut in edit mode', () => {
    const bindings = editorBindings(commandsFor(), 'edit');
    expect(bindings).toHaveLength(BOUND_SHORTCUTS.length);
  });

  it('keeps only Escape, P, ? and save in preview mode', () => {
    const combos = editorBindings(commandsFor(), 'preview').map((b) => b.combo);
    expect(combos.sort()).toEqual(['?', 'escape', 'mod+s', 'p']);
  });

  it('skips shortcuts without a command', () => {
    expect(editorBindings({ undo: () => true }, 'edit').map((b) => b.combo)).toEqual(['mod+z']);
  });

  it('lets save and export fire inside text fields only', () => {
    const byCombo = Object.fromEntries(
      editorBindings(commandsFor(), 'edit').map((b) => [b.combo, b]),
    );
    expect(byCombo['mod+s'].allowInInputs).toBe(true);
    expect(byCombo['mod+e'].allowInInputs).toBe(true);
    expect(byCombo['mod+z'].allowInInputs).toBe(false);
  });

  it('pauses while an overlay is open, except save', () => {
    const commands = commandsFor();
    const bindings = editorBindings(commands, 'edit', { isBlocked: () => true });
    const run = (combo) => bindings.find((b) => b.combo === combo).handler({ preventDefault() {} });
    run('mod+z');
    run('mod+s');
    expect(commands.undo).not.toHaveBeenCalled();
    expect(commands.save).toHaveBeenCalledOnce();
  });

  it('runs the command and prevents the browser default only when handled', () => {
    const commands = commandsFor(false);
    const escape = editorBindings(commands, 'edit', { isBlocked: () => false }).find(
      (b) => b.combo === 'escape',
    );
    expect(escape.preventDefault).toBe(false);
    const event = { defaultPrevented: false, preventDefault: vi.fn() };
    escape.handler(event);
    expect(commands.escape).toHaveBeenCalledOnce();
    expect(event.preventDefault).not.toHaveBeenCalled();

    commands.escape.mockReturnValue(true);
    escape.handler(event);
    expect(event.preventDefault).toHaveBeenCalledOnce();
  });
});
