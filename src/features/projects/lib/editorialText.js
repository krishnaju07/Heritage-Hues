/*
 * Line and word splits for editorial headlines (DESIGN_SYSTEM.md, Type: italic for the second
 * beat of a headline). Pure, so the layouts that use them stay declarative.
 */

/**
 * A title broken as on the lookbook cover: first word, middle words, last word
 * ("Where / Ajrakh Meets / Kalamkari"). Titles of one or two words stay on one line.
 * @param {string} title
 * @returns {string[]} the lines, never empty for a non-empty title
 */
export function coverLines(title) {
  const words = String(title ?? '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length < 3) return words.length ? [words.join(' ')] : [];
  return [words[0], words.slice(1, -1).join(' '), words[words.length - 1]];
}

/**
 * Split off the last word, the one set in italic ("rough becomes" + "remarkable").
 * @param {string} text
 * @returns {{ lead: string, last: string }} lead keeps its trailing space; a single word is all `last`
 */
export function splitLastWord(text) {
  const clean = String(text ?? '').trim();
  const at = clean.lastIndexOf(' ');
  if (at < 0) return { lead: '', last: clean };
  return { lead: clean.slice(0, at + 1), last: clean.slice(at + 1) };
}
