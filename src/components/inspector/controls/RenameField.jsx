import { useEffect, useRef, useState } from 'react';

/**
 * Inline rename input for a layer row. It takes focus and selects its text on
 * mount (rename always starts from an explicit action). Enter commits and
 * returns focus to the row, a blur commits and leaves focus where it went,
 * Escape cancels. The owner sanitises and decides whether anything changed.
 *
 * @param {object} props
 * @param {string} props.label                      accessible name, e.g. "Print layer name"
 * @param {string} props.initial                    text the field starts with
 * @param {string} [props.placeholder]              shown when cleared (e.g. the name it falls back to)
 * @param {number} props.maxLength
 * @param {(value: string) => void} props.onCommit  raw text, called once on Enter or blur
 * @param {(restoreFocus: boolean) => void} props.onFinish   always called once, after onCommit
 */
export function RenameField({ label, initial, placeholder, maxLength, onCommit, onFinish }) {
  const [value, setValue] = useState(initial);
  const inputRef = useRef(null);
  const done = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const finish = (commit, restoreFocus) => {
    if (done.current) return;
    done.current = true;
    if (commit) onCommit(value);
    onFinish(restoreFocus);
  };

  return (
    <input
      ref={inputRef}
      type="text"
      aria-label={label}
      value={value}
      placeholder={placeholder}
      maxLength={maxLength}
      spellCheck={false}
      autoComplete="off"
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => finish(true, false)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          finish(true, true);
        } else if (event.key === 'Escape') {
          // Keep Escape from also closing the sheet or clearing the canvas selection.
          event.preventDefault();
          event.stopPropagation();
          finish(false, true);
        }
      }}
      className="h-8 min-w-0 flex-1 rounded-xs border border-focus bg-sunken px-2 text-body text-ink outline-none placeholder:text-ink-subtle"
    />
  );
}
