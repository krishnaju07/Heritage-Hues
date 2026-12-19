/*
 * Keyboard combo parsing, matching and display.
 * Combos: 'mod+shift+z', 'shift+]', 'delete', '?', 'mod+=, mod+plus'.
 * `mod` is ⌘ on Apple platforms and Ctrl elsewhere.
 */

const MODIFIERS = {
  mod: 'mod',
  cmd: 'meta',
  command: 'meta',
  meta: 'meta',
  ctrl: 'ctrl',
  control: 'ctrl',
  shift: 'shift',
  alt: 'alt',
  option: 'alt',
  opt: 'alt',
};

const KEY_ALIASES = {
  esc: 'escape',
  del: 'delete',
  return: 'enter',
  space: ' ',
  spacebar: ' ',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
  plus: '+',
  comma: ',',
  period: '.',
  slash: '/',
  minus: '-',
  equal: '=',
  pgup: 'pageup',
  pgdn: 'pagedown',
};

const PUNCTUATION_CODES = {
  '[': 'BracketLeft',
  ']': 'BracketRight',
  '\\': 'Backslash',
  '/': 'Slash',
  '-': 'Minus',
  '=': 'Equal',
  ',': 'Comma',
  '.': 'Period',
  ';': 'Semicolon',
  "'": 'Quote',
  '`': 'Backquote',
};

/** Characters that already need Shift on common layouts: Shift is not compared for them. */
const SHIFTED_SYMBOLS = new Set('~!@#$%^&*()_+{}|:"<>?'.split(''));

/** @typedef {{ key: string, code: string | null, mod: boolean, ctrl: boolean, meta: boolean, shift: boolean, alt: boolean }} ParsedHotkey */

/** Apple platforms use ⌘ for `mod`. */
export function isApplePlatform() {
  if (typeof navigator === 'undefined') return false;
  const platform = navigator.userAgentData?.platform ?? navigator.platform ?? navigator.userAgent ?? '';
  return /mac|iphone|ipad|ipod/i.test(platform);
}

function codeForKey(key) {
  if (/^[a-z]$/.test(key)) return `Key${key.toUpperCase()}`;
  if (/^[0-9]$/.test(key)) return `Digit${key}`;
  return PUNCTUATION_CODES[key] ?? null;
}

/**
 * Parse one combo.
 * @param {string} combo e.g. 'mod+shift+z'
 * @returns {ParsedHotkey}
 * @throws {Error} on empty combos, unknown shapes or more than one non-modifier key
 */
export function parseHotkey(combo) {
  if (typeof combo !== 'string' || combo.trim() === '') {
    throw new Error(`Invalid hotkey: ${JSON.stringify(combo)}`);
  }
  const text = combo.trim().toLowerCase();
  // '+' itself may be the key: 'mod++' or '+'.
  let parts;
  if (text === '+') parts = ['+'];
  else if (text.endsWith('++')) parts = [...text.slice(0, -2).split('+'), '+'];
  else parts = text.split('+');

  const parsed = { key: '', code: null, mod: false, ctrl: false, meta: false, shift: false, alt: false };
  parts.forEach((rawPart, index) => {
    const part = rawPart.trim();
    if (!part) throw new Error(`Invalid hotkey: "${combo}"`);
    const modifier = MODIFIERS[part];
    const isLast = index === parts.length - 1;
    if (modifier && !isLast) {
      parsed[modifier] = true;
      return;
    }
    if (parsed.key) throw new Error(`Hotkey "${combo}" has more than one key`);
    parsed.key = KEY_ALIASES[part] ?? part;
  });
  parsed.code = codeForKey(parsed.key);
  return parsed;
}

/**
 * Split a list of alternatives ('mod+shift+z, mod+y') and parse each.
 * A comma right after '+' is the comma key ('mod+,').
 * @param {string} combos
 * @returns {ParsedHotkey[]}
 */
export function parseHotkeys(combos) {
  return String(combos)
    .split(/(?<!\+)\s*,\s*/)
    .filter((part) => part.trim() !== '')
    .map(parseHotkey);
}

const isAsciiPrintable = (key) => key.length === 1 && key >= ' ' && key <= '~';

/**
 * Does a keyboard event match a parsed combo? Modifiers must match exactly.
 * The produced character is compared first; the physical key code is a
 * fallback when Shift/Alt changed the character ('shift+]' gives '}') or
 * a non-Latin layout is active.
 * @param {KeyboardEvent} event
 * @param {ParsedHotkey} hotkey
 * @param {boolean} [apple]
 */
export function matchesHotkey(event, hotkey, apple = isApplePlatform()) {
  const wantCtrl = hotkey.ctrl || (hotkey.mod && !apple);
  const wantMeta = hotkey.meta || (hotkey.mod && apple);
  if (Boolean(event.ctrlKey) !== wantCtrl || Boolean(event.metaKey) !== wantMeta) return false;
  if (Boolean(event.altKey) !== hotkey.alt) return false;
  if (!SHIFTED_SYMBOLS.has(hotkey.key) && Boolean(event.shiftKey) !== hotkey.shift) return false;

  const key = String(event.key ?? '').toLowerCase();
  if (key === hotkey.key) return true;
  if (!hotkey.code || event.code !== hotkey.code) return false;
  return hotkey.shift || hotkey.alt || !isAsciiPrintable(key);
}

/**
 * Focus is in a place where keys type text: shortcuts should stay quiet.
 * @param {EventTarget | null} target
 */
export function isTypingTarget(target) {
  if (!(target instanceof Element)) return false;
  if (target.closest('[contenteditable=""], [contenteditable="true"], [role="textbox"]')) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag !== 'INPUT') return false;
  const type = (target.getAttribute('type') ?? 'text').toLowerCase();
  return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image'].includes(type);
}

const APPLE_SYMBOLS = { ctrl: '⌃', alt: '⌥', shift: '⇧', meta: '⌘' };
const OTHER_LABELS = { ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Win' };
const KEY_LABELS = {
  ' ': ['Space', 'Space'],
  escape: ['Esc', 'Esc'],
  enter: ['↵', 'Enter'],
  delete: ['⌦', 'Del'],
  backspace: ['⌫', 'Backspace'],
  tab: ['⇥', 'Tab'],
  arrowup: ['↑', '↑'],
  arrowdown: ['↓', '↓'],
  arrowleft: ['←', '←'],
  arrowright: ['→', '→'],
  pageup: ['PgUp', 'PgUp'],
  pagedown: ['PgDn', 'PgDn'],
  home: ['Home', 'Home'],
  end: ['End', 'End'],
};

/**
 * Key labels for display, modifiers first: ['⇧', '⌘', 'Z'] or ['Ctrl', 'Shift', 'Z'].
 * Only the first alternative of a list is formatted.
 * @param {string} combos
 * @param {{ apple?: boolean }} [options]
 * @returns {string[]}
 */
export function formatHotkeyParts(combos, { apple = isApplePlatform() } = {}) {
  const [hotkey] = parseHotkeys(combos);
  if (!hotkey) return [];
  const labels = apple ? APPLE_SYMBOLS : OTHER_LABELS;
  const ctrl = hotkey.ctrl || (hotkey.mod && !apple);
  const meta = hotkey.meta || (hotkey.mod && apple);
  const order = apple ? ['ctrl', 'alt', 'shift', 'meta'] : ['ctrl', 'meta', 'alt', 'shift'];
  const active = { ctrl, meta, alt: hotkey.alt, shift: hotkey.shift };
  const parts = order.filter((name) => active[name]).map((name) => labels[name]);
  parts.push(keyLabel(hotkey.key, apple));
  return parts;
}

function keyLabel(key, apple) {
  const named = KEY_LABELS[key];
  if (named) return named[apple ? 0 : 1];
  if (key.length === 1 || /^f\d{1,2}$/.test(key)) return key.toUpperCase();
  return capitalize(key);
}

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** KeyboardEvent.key names used by aria-keyshortcuts. */
const ARIA_KEY_NAMES = {
  ' ': 'Space',
  arrowup: 'ArrowUp',
  arrowdown: 'ArrowDown',
  arrowleft: 'ArrowLeft',
  arrowright: 'ArrowRight',
  pageup: 'PageUp',
  pagedown: 'PageDown',
};

/**
 * Human label: '⇧⌘Z' on Apple platforms, 'Ctrl+Shift+Z' elsewhere.
 * @param {string} combos
 * @param {{ apple?: boolean }} [options]
 */
export function formatHotkey(combos, options = {}) {
  const apple = options.apple ?? isApplePlatform();
  return formatHotkeyParts(combos, { apple }).join(apple ? '' : '+');
}

/**
 * Value for the aria-keyshortcuts attribute: 'Control+Shift+Z Control+Y'.
 * @param {string} combos
 * @param {{ apple?: boolean }} [options]
 */
export function toAriaKeyShortcuts(combos, { apple = isApplePlatform() } = {}) {
  const ariaKey = (key) => ARIA_KEY_NAMES[key] ?? (key.length === 1 ? key.toUpperCase() : capitalize(key));
  return parseHotkeys(combos)
    .map((hotkey) => {
      const parts = [];
      if (hotkey.ctrl || (hotkey.mod && !apple)) parts.push('Control');
      if (hotkey.meta || (hotkey.mod && apple)) parts.push('Meta');
      if (hotkey.alt) parts.push('Alt');
      if (hotkey.shift) parts.push('Shift');
      parts.push(ariaKey(hotkey.key));
      return parts.join('+');
    })
    .join(' ');
}
