import { useId } from 'react';
import { cx } from '../internal/cx.js';

/**
 * On/off toggle (role switch) with an optional label and description.
 * The whole row is the hit area (32 px, 44 px on touch).
 *
 * @param {object} props
 * @param {boolean} props.checked
 * @param {(checked: boolean) => void} props.onCheckedChange
 * @param {import('react').ReactNode} [props.label]
 * @param {import('react').ReactNode} [props.description]
 * @param {boolean} [props.disabled]
 * @param {'start' | 'end'} [props.labelPosition='end'] label after (default) or before the switch
 * @param {string} [props['aria-label']] when there is no visible label
 * @param {import('react').Ref<HTMLButtonElement>} [props.ref]
 */
export function Switch({ checked, onCheckedChange, label, description, disabled = false, labelPosition = 'end', className, id, ref, ...rest }) {
  const generated = useId();
  const switchId = id ?? `${generated}-switch`;
  const labelId = label ? `${generated}-label` : undefined;
  const descriptionId = description ? `${generated}-description` : undefined;

  const control = (
    <button
      ref={ref}
      id={switchId}
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-labelledby={labelId}
      aria-describedby={descriptionId}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cx(
        'group relative inline-flex h-[1.125rem] w-8 shrink-0 items-center rounded-full border border-transparent transition-colors duration-150',
        'bg-line-strong hover:bg-ink-subtle/60 aria-checked:bg-primary aria-checked:hover:bg-primary-hover',
        // Labelled switches dim the whole row instead.
        label ? 'disabled:cursor-not-allowed' : 'disabled:cursor-not-allowed disabled:opacity-50',
        // Invisible extension to a 32 / 44 px hit area.
        "after:absolute after:-inset-x-1.5 after:-inset-y-2 after:content-[''] pointer-coarse:after:-inset-y-3.5",
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="ml-0.5 size-3.5 rounded-full bg-primary-fg shadow-hairline transition-transform duration-200 ease-out-quint group-aria-checked:translate-x-3"
      />
    </button>
  );

  if (!label) return <span className={cx('inline-flex', className)}>{control}</span>;

  return (
    <div className={cx('flex min-h-8 items-start gap-3 pointer-coarse:min-h-11', labelPosition === 'start' && 'flex-row-reverse justify-between', disabled && 'opacity-50', className)}>
      <span className="flex h-8 items-center pointer-coarse:h-11">{control}</span>
      <span className="grid min-w-0 flex-1 gap-0.5 py-1.5 pointer-coarse:py-3">
        <label id={labelId} htmlFor={switchId} className={cx('text-body text-ink', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}>
          {label}
        </label>
        {description ? (
          <span id={descriptionId} className="text-label text-ink-subtle">
            {description}
          </span>
        ) : null}
      </span>
    </div>
  );
}
