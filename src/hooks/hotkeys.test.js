import { describe, expect, it } from 'vitest';
import { formatHotkey, isTypingTarget, matchesHotkey, parseHotkey, parseHotkeys, toAriaKeyShortcuts } from './hotkeys.js';

const key = (init) => ({ ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, code: '', ...init });

describe('parseHotkey', () => {
  it('parses modifiers and the key', () => {
    expect(parseHotkey('mod+shift+z')).toMatchObject({ key: 'z', code: 'KeyZ', mod: true, shift: true, ctrl: false, meta: false, alt: false });
    expect(parseHotkey('Ctrl+Alt+Delete')).toMatchObject({ key: 'delete', ctrl: true, alt: true });
    expect(parseHotkey('cmd+option+k')).toMatchObject({ key: 'k', meta: true, alt: true });
  });

  it('supports punctuation, aliases and + as a key', () => {
    expect(parseHotkey('shift+]')).toMatchObject({ key: ']', code: 'BracketRight', shift: true });
    expect(parseHotkey('?')).toMatchObject({ key: '?', shift: false });
    expect(parseHotkey('esc').key).toBe('escape');
    expect(parseHotkey('space').key).toBe(' ');
    expect(parseHotkey('mod++')).toMatchObject({ key: '+', mod: true });
    expect(parseHotkey('mod+plus')).toMatchObject({ key: '+', mod: true });
    expect(parseHotkey('shift').key).toBe('shift');
  });

  it('rejects malformed combos', () => {
    expect(() => parseHotkey('')).toThrow();
    expect(() => parseHotkey('mod+')).toThrow();
    expect(() => parseHotkey('a+b')).toThrow(/more than one key/);
  });

  it('splits alternatives but keeps the comma key', () => {
    expect(parseHotkeys('mod+shift+z, mod+y').map((h) => h.key)).toEqual(['z', 'y']);
    expect(parseHotkeys('mod+,').map((h) => h.key)).toEqual([',']);
    expect(parseHotkeys('delete, backspace').map((h) => h.key)).toEqual(['delete', 'backspace']);
  });
});

describe('matchesHotkey', () => {
  it('maps mod to Ctrl elsewhere and Cmd on Apple platforms', () => {
    const undo = parseHotkey('mod+z');
    expect(matchesHotkey(key({ key: 'z', ctrlKey: true }), undo, false)).toBe(true);
    expect(matchesHotkey(key({ key: 'z', metaKey: true }), undo, false)).toBe(false);
    expect(matchesHotkey(key({ key: 'z', metaKey: true }), undo, true)).toBe(true);
    expect(matchesHotkey(key({ key: 'z', ctrlKey: true }), undo, true)).toBe(false);
  });

  it('requires modifiers to match exactly', () => {
    const undo = parseHotkey('mod+z');
    expect(matchesHotkey(key({ key: 'Z', ctrlKey: true, shiftKey: true }), undo, false)).toBe(false);
    expect(matchesHotkey(key({ key: 'Z', ctrlKey: true, shiftKey: true }), parseHotkey('mod+shift+z'), false)).toBe(true);
    expect(matchesHotkey(key({ key: 'z' }), undo, false)).toBe(false);
  });

  it('matches shifted punctuation through the physical key', () => {
    // Shift+] produces "}" on US layouts.
    expect(matchesHotkey(key({ key: '}', code: 'BracketRight', shiftKey: true, ctrlKey: true }), parseHotkey('mod+shift+]'), false)).toBe(true);
    expect(matchesHotkey(key({ key: ']', code: 'BracketRight', ctrlKey: true }), parseHotkey('mod+]'), false)).toBe(true);
  });

  it('ignores Shift for symbols that need it', () => {
    expect(matchesHotkey(key({ key: '?', code: 'Slash', shiftKey: true }), parseHotkey('?'), false)).toBe(true);
  });

  it('falls back to the key code for Alt-modified letters (macOS)', () => {
    expect(matchesHotkey(key({ key: 'Ω', code: 'KeyZ', altKey: true }), parseHotkey('alt+z'), true)).toBe(true);
  });

  it('matches named keys', () => {
    expect(matchesHotkey(key({ key: 'Delete' }), parseHotkey('delete'), false)).toBe(true);
    expect(matchesHotkey(key({ key: 'Escape' }), parseHotkey('esc'), false)).toBe(true);
    expect(matchesHotkey(key({ key: ' ' }), parseHotkey('space'), false)).toBe(true);
  });
});

describe('display helpers', () => {
  it('formats for each platform', () => {
    expect(formatHotkey('mod+shift+z', { apple: true })).toBe('⇧⌘Z');
    expect(formatHotkey('mod+shift+z', { apple: false })).toBe('Ctrl+Shift+Z');
    expect(formatHotkey('delete', { apple: false })).toBe('Del');
    expect(formatHotkey('mod+]', { apple: false })).toBe('Ctrl+]');
    expect(formatHotkey('?', { apple: false })).toBe('?');
  });

  it('builds aria-keyshortcuts values', () => {
    expect(toAriaKeyShortcuts('mod+shift+z, mod+y', { apple: false })).toBe('Control+Shift+Z Control+Y');
    expect(toAriaKeyShortcuts('mod+z', { apple: true })).toBe('Meta+Z');
    expect(toAriaKeyShortcuts('arrowup')).toBe('ArrowUp');
  });
});

describe('isTypingTarget', () => {
  it('recognises text entry targets only', () => {
    const text = document.createElement('input');
    const checkbox = Object.assign(document.createElement('input'), { type: 'checkbox' });
    const range = Object.assign(document.createElement('input'), { type: 'range' });
    const area = document.createElement('textarea');
    const editable = document.createElement('div');
    editable.setAttribute('contenteditable', 'true');
    const button = document.createElement('button');
    expect(isTypingTarget(text)).toBe(true);
    expect(isTypingTarget(area)).toBe(true);
    expect(isTypingTarget(editable)).toBe(true);
    expect(isTypingTarget(checkbox)).toBe(false);
    expect(isTypingTarget(range)).toBe(false);
    expect(isTypingTarget(button)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
