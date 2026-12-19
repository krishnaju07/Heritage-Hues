import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';
import { Field, useFieldControl } from './Field.jsx';
import { FRAMED_INPUT_CLASSES, INPUT_CLASSES, INPUT_FRAME_CLASSES, INPUT_HEIGHTS } from './inputStyles.js';

/**
 * Single-line text input. With `label` it renders its own Field (label,
 * description, error); without, it joins a surrounding Field or stands alone
 * (then give it an aria-label).
 *
 * Native input props pass through (`value`, `onChange(event)`, `placeholder`,
 * `maxLength`, `autoComplete` …); `onValueChange(value)` is a shortcut.
 *
 * @param {object} props
 * @param {import('react').ReactNode} [props.label]
 * @param {import('react').ReactNode} [props.description]
 * @param {import('react').ReactNode} [props.error]
 * @param {boolean} [props.labelHidden]
 * @param {import('react').ElementType | import('react').ReactElement} [props.icon] leading icon
 * @param {import('react').ReactNode} [props.suffix]  trailing text or control (unit, button)
 * @param {'sm' | 'md'} [props.size='sm']  32 / 36 px (44 px on touch)
 * @param {(value: string) => void} [props.onValueChange]
 * @param {import('react').Ref<HTMLInputElement>} [props.ref]
 */
export function TextField({ label, description, error, labelHidden, required, ...rest }) {
  if (label === undefined || label === null) return <TextInput required={required} {...rest} />;
  return (
    <Field label={label} description={description} error={error} labelHidden={labelHidden} required={required} id={rest.id} disabled={rest.disabled}>
      <TextInput required={required} {...rest} />
    </Field>
  );
}

function TextInput({ icon, suffix, size = 'sm', className, inputClassName, onChange, onValueChange, type = 'text', ...rest }) {
  const control = useFieldControl(rest);
  const handleChange = (event) => {
    onChange?.(event);
    onValueChange?.(event.target.value);
  };
  const height = INPUT_HEIGHTS[size] ?? INPUT_HEIGHTS.sm;

  if (!icon && !suffix) {
    return <input type={type} {...rest} {...control} onChange={handleChange} className={cx(INPUT_CLASSES, height, className)} />;
  }
  return (
    <div className={cx(INPUT_FRAME_CLASSES, height, className)}>
      {renderIcon(icon, { size: 15, className: 'shrink-0 text-ink-subtle' })}
      <input type={type} {...rest} {...control} onChange={handleChange} className={cx(FRAMED_INPUT_CLASSES, inputClassName)} />
      {suffix ? <span className="flex shrink-0 items-center text-label text-ink-subtle">{suffix}</span> : null}
    </div>
  );
}
