import { describe, expect, it } from 'vitest';
import { parseHotkeys } from '@/hooks';
import {
  BOUND_SHORTCUTS,
  SHORTCUT_GROUPS,
  SHORTCUTS,
  comboFor,
  groupShortcuts,
  shortcutFor,
  shortcutKeys,
} from './shortcuts.js';

// Every binding docs/ARCHITECTURE.md §17 requires, by command id.
const REQUIRED = [
  'undo',
  'redo',
  'duplicate',
  'delete',
  'group',
  'ungroup',
  'bringForward',
  'sendBackward',
  'bringToFront',
  'sendToBack',
  'lock',
  'copy',
  'paste',
  'selectAll',
  'escape',
  'toolSelect',
  'toolHand',
  'flipView',
  'zoomFit',
  'zoomIn',
  'zoomOut',
  'preview',
  'compare',
  'loupe',
  'grid',
  'export',
  'save',
  'shortcuts',
];

const signature = (h) => [h.mod, h.ctrl, h.meta, h.shift, h.alt, h.key].join('|');

describe('SHORTCUTS', () => {
  it('covers every shortcut of the contract', () => {
    const ids = SHORTCUTS.map((s) => s.id);
    for (const id of REQUIRED) expect(ids).toContain(id);
  });

  it('parses with the useHotkeys syntax', () => {
    for (const s of SHORTCUTS) expect(() => parseHotkeys(s.combo)).not.toThrow();
  });

  it('has unique ids and never binds one key combination twice', () => {
    const ids = SHORTCUTS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const all = SHORTCUTS.flatMap((s) => parseHotkeys(s.combo).map(signature));
    expect(new Set(all).size).toBe(all.length);
  });

  it('gives every shortcut a label and a known group', () => {
    const groups = SHORTCUT_GROUPS.map((g) => g.id);
    for (const s of SHORTCUTS) {
      expect(s.label.length).toBeGreaterThan(2);
      expect(groups).toContain(s.group);
    }
  });

  it('binds the contract keys', () => {
    const keysOf = (id) => parseHotkeys(SHORTCUTS.find((s) => s.id === id).combo).map(signature);
    expect(keysOf('undo')).toEqual(['true|false|false|false|false|z']);
    expect(keysOf('redo')).toEqual([
      'true|false|false|true|false|z',
      'false|true|false|false|false|y',
    ]);
    expect(keysOf('delete')).toEqual([
      'false|false|false|false|false|delete',
      'false|false|false|false|false|backspace',
    ]);
    expect(keysOf('compare')).toEqual(['false|false|false|false|false|\\']);
    expect(keysOf('bringToFront')).toEqual(['true|false|false|true|false|]']);
  });

  it('leaves canvas-owned keys (nudge, space-pan) to the canvas', () => {
    const bound = BOUND_SHORTCUTS.map((s) => s.id);
    expect(bound).not.toContain('nudge');
    expect(bound).not.toContain('panHold');
    expect(bound).toContain('undo');
  });

  it('lets save and export fire while typing, and keeps preview/help/escape/save alive outside edit mode', () => {
    const byId = Object.fromEntries(SHORTCUTS.map((s) => [s.id, s]));
    expect(byId.save.inInputs && byId.export.inInputs).toBe(true);
    expect(byId.undo.inInputs).toBeUndefined();
    expect(
      SHORTCUTS.filter((s) => s.anyMode)
        .map((s) => s.id)
        .sort(),
    ).toEqual(['escape', 'preview', 'save', 'shortcuts']);
  });
});

describe('display helpers', () => {
  it('formats keys for Apple and other platforms', () => {
    const redo = SHORTCUTS.find((s) => s.id === 'redo');
    expect(shortcutKeys(redo, { apple: true })).toEqual(['⇧', '⌘', 'Z']);
    expect(shortcutKeys(redo, { apple: false })).toEqual(['Ctrl', 'Shift', 'Z']);
    expect(shortcutKeys(SHORTCUTS.find((s) => s.id === 'nudge'))).toEqual(['←', '↑', '→', '↓']);
  });

  it('groups shortcuts in group order without losing any', () => {
    const grouped = groupShortcuts();
    expect(grouped.map((g) => g.id)).toEqual(SHORTCUT_GROUPS.map((g) => g.id));
    expect(grouped.reduce((n, g) => n + g.items.length, 0)).toBe(SHORTCUTS.length);
  });

  it('formats a tooltip hint', () => {
    expect(shortcutFor('undo', { apple: true })).toBe('⌘Z');
    expect(shortcutFor('redo', { apple: false })).toBe('Ctrl+Shift+Z');
    expect(shortcutFor('missing')).toBe('');
  });

  it('exposes the raw combo for IconButton shortcuts', () => {
    expect(comboFor('redo')).toBe('mod+shift+z, ctrl+y');
    expect(comboFor('missing')).toBeUndefined();
  });
});
