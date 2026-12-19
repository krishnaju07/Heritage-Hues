import { useCallback, useRef } from 'react';

const RESET_MS = 600;

/**
 * Index of the next item whose label starts with the query, searching after
 * `currentIndex` and wrapping. Repeating one letter ('lll') cycles through the
 * items starting with that letter.
 * @param {string[]} labels
 * @param {string} query
 * @param {number} currentIndex -1 when nothing is active
 * @param {(index: number) => boolean} [isDisabled]
 * @returns {number} -1 when nothing matches
 */
export function findTypeaheadMatch(labels, query, currentIndex, isDisabled = () => false) {
  const normalized = query.toLowerCase();
  if (!normalized || labels.length === 0) return -1;
  const repeated = normalized.split('').every((char) => char === normalized[0]);
  const search = repeated ? normalized[0] : normalized;
  // A single repeated letter moves on from the current item; a longer query may stay on it.
  const start = currentIndex < 0 ? 0 : (currentIndex + (repeated ? 1 : 0)) % labels.length;
  for (let step = 0; step < labels.length; step += 1) {
    const index = (start + step) % labels.length;
    if (isDisabled(index)) continue;
    if (labels[index].trim().toLowerCase().startsWith(search)) return index;
  }
  return -1;
}

/** True for keys that type a character (typeahead input). */
export function isPrintableKey(event) {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

/**
 * Typeahead buffer that resets after a short pause.
 * @returns {(char: string) => string} append a character, returns the current query
 */
export function useTypeahead() {
  const bufferRef = useRef('');
  const timerRef = useRef(null);
  return useCallback((char) => {
    clearTimeout(timerRef.current);
    bufferRef.current += char;
    timerRef.current = setTimeout(() => {
      bufferRef.current = '';
    }, RESET_MS);
    return bufferRef.current;
  }, []);
}
