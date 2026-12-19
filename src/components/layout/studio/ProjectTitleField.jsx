import { useId, useRef, useState } from 'react';
import { CAPS } from '@/constants';
import { cn, sanitizeText } from '@/utils';

/**
 * Inline-editable design name. Looks like a title until hovered or focused;
 * Enter or blur commits, Escape restores the saved name. Input is sanitised
 * (control characters stripped, whitespace collapsed) and capped; an empty
 * name is refused and the previous one restored.
 *
 * @param {object} props
 * @param {string} props.value                 the saved name
 * @param {(name: string) => void} props.onCommit  called only with a changed, clean name
 * @param {number} [props.maxLength]
 * @param {string} [props.label]               accessible name of the field
 * @param {string} [props.className]
 */
export function ProjectTitleField({
  value,
  onCommit,
  maxLength = CAPS.projectNameLength,
  label = 'Design name',
  className,
}) {
  const [draft, setDraft] = useState(null);
  const inputRef = useRef(null);
  // Enter and Escape finish the edit themselves; the blur that follows must not commit again.
  const settledRef = useRef(false);
  const hintId = useId();
  const editing = draft !== null;
  const shown = editing ? draft : value;

  const commit = () => {
    if (settledRef.current) {
      settledRef.current = false;
      return;
    }
    if (!editing) return;
    const clean = sanitizeText(draft, maxLength);
    setDraft(null);
    if (clean && clean !== value) onCommit(clean);
  };

  const finish = (save) => {
    if (save) commit();
    else setDraft(null);
    settledRef.current = true;
    inputRef.current?.blur();
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      finish(true);
    } else if (event.key === 'Escape') {
      // Escape belongs to the field while editing (it would otherwise clear the canvas selection).
      event.preventDefault();
      event.stopPropagation();
      finish(false);
    }
  };

  return (
    <span className={cn('relative inline-grid min-w-0 max-w-full align-middle', className)}>
      {/* Sizer: an invisible copy of the text gives the input its width. */}
      <span
        aria-hidden
        className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre border border-transparent pl-2 pr-2.5 text-body font-medium"
      >
        {shown || 'Untitled design'}
      </span>
      <input
        ref={inputRef}
        type="text"
        // size=1 drops the input's intrinsic ~20ch width so the sizer decides it.
        size={1}
        value={shown}
        maxLength={maxLength}
        aria-label={label}
        aria-describedby={hintId}
        spellCheck={false}
        autoComplete="off"
        onFocus={(event) => {
          settledRef.current = false;
          setDraft(value);
          event.currentTarget.select();
        }}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
        className={cn(
          'col-start-1 row-start-1 h-8 w-full min-w-[6ch] truncate rounded-sm border border-transparent bg-transparent px-2',
          'text-body font-medium text-ink transition-colors duration-150 ease-out-quint',
          'hover:border-line focus:border-line-strong focus:bg-sunken focus:outline-none',
          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
        )}
      />
      <span id={hintId} className="sr-only">
        Press Enter to rename, Escape to cancel.
      </span>
    </span>
  );
}
