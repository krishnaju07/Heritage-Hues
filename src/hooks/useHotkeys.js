import { useEffect, useMemo } from 'react';
import { isApplePlatform, isTypingTarget, matchesHotkey, parseHotkeys } from './hotkeys.js';
import { useLatest } from './useLatest.js';

/**
 * @typedef {(event: KeyboardEvent) => void} HotkeyHandler
 * @typedef {object} HotkeyBinding
 * @property {string} combo                 one combo or alternatives: 'mod+shift+z, mod+y'
 * @property {HotkeyHandler} handler
 * @property {boolean} [allowInInputs]      overrides the hook option for this binding (e.g. mod+s)
 * @property {boolean} [preventDefault]     overrides the hook option
 * @property {boolean} [repeat=true]        fire on auto-repeat while the key is held
 * @property {boolean} [enabled=true]
 */

/** Normalise the object or array form into a list of bindings. */
function toBindingList(bindings) {
  if (Array.isArray(bindings)) return bindings;
  return Object.entries(bindings ?? {}).map(([combo, value]) =>
    typeof value === 'function' ? { combo, handler: value } : { combo, ...value },
  );
}

/**
 * Global keyboard shortcuts.
 *
 * ```js
 * useHotkeys({
 *   'mod+z': undo,
 *   'mod+shift+z, mod+y': redo,
 *   'delete, backspace': removeSelection,
 *   'mod+s': { handler: saveNow, allowInInputs: true },
 * });
 * ```
 * Events already handled by a focused control (`defaultPrevented`), IME
 * composition and keys typed into text fields are ignored (unless allowed).
 * The first matching binding wins.
 *
 * @param {Record<string, HotkeyHandler | Omit<HotkeyBinding, 'combo'>> | HotkeyBinding[]} bindings
 * @param {object} [options]
 * @param {boolean} [options.enabled=true]
 * @param {boolean} [options.allowInInputs=false]
 * @param {boolean} [options.preventDefault=true]
 * @param {EventTarget | null} [options.target=window]
 * @param {'keydown' | 'keyup'} [options.eventType='keydown']
 */
export function useHotkeys(bindings, options = {}) {
  const { enabled = true, allowInInputs = false, preventDefault = true, target, eventType = 'keydown' } = options;
  const list = toBindingList(bindings);
  const comboSignature = list.map((binding) => binding.combo).join('\n');
  // Parse once per set of combos; invalid combos are programmer errors and throw here.
  const parsedCombos = useMemo(
    () => comboSignature.split('\n').filter(Boolean).map((combo) => parseHotkeys(combo)),
    [comboSignature],
  );
  const latest = useLatest({ list, parsedCombos, allowInInputs, preventDefault });

  useEffect(() => {
    if (!enabled) return undefined;
    const node = target === undefined ? window : target;
    if (!node) return undefined;
    const apple = isApplePlatform();

    const onKey = (event) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      const state = latest.current;
      const typing = isTypingTarget(event.target);
      for (let index = 0; index < state.list.length; index += 1) {
        const binding = state.list[index];
        const alternatives = state.parsedCombos[index];
        if (!binding || !alternatives || binding.enabled === false) continue;
        if (binding.repeat === false && event.repeat) continue;
        if (typing && !(binding.allowInInputs ?? state.allowInInputs)) continue;
        if (!alternatives.some((hotkey) => matchesHotkey(event, hotkey, apple))) continue;
        if (binding.preventDefault ?? state.preventDefault) event.preventDefault();
        binding.handler(event);
        return;
      }
    };

    node.addEventListener(eventType, onKey);
    return () => node.removeEventListener(eventType, onKey);
  }, [enabled, target, eventType, latest]);
}
