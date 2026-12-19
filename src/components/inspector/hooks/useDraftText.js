import { useState } from 'react';

/**
 * Local draft for a text field whose stored value is sanitised by the model
 * (trimmed, whitespace collapsed). Typing a trailing space would otherwise be
 * erased by the round trip. The draft follows outside changes (undo, redo,
 * another panel) whenever they differ from what the draft would store.
 *
 * @param {string} value                     stored (sanitised) value
 * @param {(raw: string) => void} onCommit    called on every edit with the raw text
 * @param {(raw: string) => string} sanitize  the same sanitiser the model applies
 * @returns {[string, (raw: string) => void]}
 */
export function useDraftText(value, onCommit, sanitize) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);

  // Adjust state during render when the stored value changes from outside.
  if (value !== seen) {
    setSeen(value);
    if (sanitize(draft) !== value) setDraft(value);
  }

  const change = (raw) => {
    setDraft(raw);
    onCommit(raw);
  };
  return [draft, change];
}
