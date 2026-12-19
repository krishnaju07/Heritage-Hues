import { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { cx } from '../internal/cx.js';
import { useMergedRefs } from '../internal/refs.js';
import { useFieldControl } from './Field.jsx';
import { FRAMED_INPUT_CLASSES, INPUT_FRAME_CLASSES, INPUT_HEIGHTS } from './inputStyles.js';

/**
 * Search input with a clear button. Escape clears a non-empty query (and
 * does not close the surrounding popover); on an empty query Escape passes on.
 *
 * @param {object} props
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {string} [props.label='Search']  accessible name
 * @param {string} [props.placeholder='Search']
 * @param {() => void} [props.onClear]
 * @param {'sm' | 'md'} [props.size='sm']
 * @param {import('react').Ref<HTMLInputElement>} [props.ref]
 */
export function SearchField({ value, onChange, label = 'Search', placeholder = 'Search', onClear, size = 'sm', className, ref, onKeyDown, ...rest }) {
  const inputRef = useRef(null);
  const mergedRef = useMergedRefs(inputRef, ref);
  const control = useFieldControl(rest);
  const hasValue = typeof value === 'string' && value.length > 0;

  const clear = () => {
    onChange?.('');
    onClear?.();
    inputRef.current?.focus();
  };

  return (
    <div role="search" className={cx(INPUT_FRAME_CLASSES, INPUT_HEIGHTS[size] ?? INPUT_HEIGHTS.sm, 'pr-0', className)}>
      <Search aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-ink-subtle" />
      <input
        ref={mergedRef}
        type="search"
        aria-label={control['aria-labelledby'] ? undefined : label}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        {...rest}
        {...control}
        value={value ?? ''}
        onChange={(event) => onChange?.(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== 'Escape' || !hasValue) return;
          event.preventDefault();
          clear();
        }}
        className={cx(FRAMED_INPUT_CLASSES, '[&::-webkit-search-cancel-button]:appearance-none')}
      />
      {hasValue ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={clear}
          className="flex size-8 shrink-0 items-center justify-center rounded-sm text-ink-subtle transition-colors duration-150 hover:text-ink pointer-coarse:size-11"
        >
          <X aria-hidden="true" size={14} strokeWidth={2} />
        </button>
      ) : (
        <span className="w-1.5 shrink-0" aria-hidden="true" />
      )}
    </div>
  );
}
