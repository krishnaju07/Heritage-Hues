import { useId, useLayoutEffect, useRef } from 'react';
import { Check, Minus } from 'lucide-react';
import { cx } from '../internal/cx.js';
import { useMergedRefs } from '../internal/refs.js';

/**
 * Native checkbox with the atelier look; supports an indeterminate state
 * (`checked="indeterminate"`, e.g. "some layers visible"). The invisible
 * native input spans a 32 px square (44 px on touch) around the 16 px box.
 *
 * @param {object} props
 * @param {boolean | 'indeterminate'} props.checked
 * @param {(checked: boolean) => void} props.onCheckedChange
 * @param {import('react').ReactNode} [props.label]
 * @param {import('react').ReactNode} [props.description]
 * @param {boolean} [props.disabled]
 * @param {string} [props['aria-label']] when there is no visible label
 * @param {import('react').Ref<HTMLInputElement>} [props.ref]
 */
export function Checkbox({ checked, onCheckedChange, label, description, disabled = false, className, id, ref, ...rest }) {
  const generated = useId();
  const inputId = id ?? `${generated}-checkbox`;
  const descriptionId = description ? `${generated}-description` : undefined;
  const inputRef = useRef(null);
  const mergedRef = useMergedRefs(inputRef, ref);
  const indeterminate = checked === 'indeterminate';

  useLayoutEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const Mark = indeterminate ? Minus : Check;
  return (
    <div className={cx('flex min-h-8 items-start gap-1 pointer-coarse:min-h-11', disabled && 'opacity-60', className)}>
      <span className="relative -ml-2 flex size-8 shrink-0 items-center justify-center pointer-coarse:size-11">
        <input
          ref={mergedRef}
          id={inputId}
          type="checkbox"
          checked={checked === true}
          disabled={disabled}
          aria-describedby={descriptionId}
          onChange={(event) => onCheckedChange?.(event.target.checked)}
          className="peer absolute inset-0 m-0 size-full cursor-pointer appearance-none rounded-sm outline-none focus-visible:outline-none disabled:cursor-not-allowed"
          {...rest}
        />
        <span
          aria-hidden="true"
          className={cx(
            'pointer-events-none flex size-4 items-center justify-center rounded-xs border border-line-strong bg-surface text-primary-fg transition-colors duration-150',
            'peer-hover:border-ink-subtle peer-checked:border-primary peer-checked:bg-primary peer-indeterminate:border-primary peer-indeterminate:bg-primary',
            'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus',
            '[&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100 peer-indeterminate:[&>svg]:opacity-100',
          )}
        >
          <Mark size={12} strokeWidth={3} />
        </span>
      </span>
      {label ? (
        <span className="grid min-w-0 gap-0.5 py-1.5 pointer-coarse:py-3">
          <label htmlFor={inputId} className={cx('text-body text-ink', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}>
            {label}
          </label>
          {description ? (
            <span id={descriptionId} className="text-label text-ink-subtle">
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
