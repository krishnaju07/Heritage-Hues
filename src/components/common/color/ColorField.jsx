import { ChevronDown } from 'lucide-react';
import { cx } from '../internal/cx.js';
import { Popover } from '../overlays/Popover.jsx';
import { Field, useFieldControl } from '../forms/Field.jsx';
import { ColorPicker } from './ColorPicker.jsx';
import { normalizeHex } from './colorMath.js';

/**
 * Colour control: a chip + hex trigger that opens a ColorPicker popover.
 *
 * @param {object} props
 * @param {import('react').ReactNode} [props.label]   renders a Field (else give aria-label)
 * @param {string | null} props.value
 * @param {(hex: string | null) => void} props.onChange
 * @param {() => void} [props.onChangeStart]
 * @param {() => void} [props.onChangeEnd]
 * @param {string[]} [props.swatches]
 * @param {string} [props.swatchesLabel]
 * @param {boolean} [props.allowNone]   offer "No colour" (null), e.g. transparent border ground
 * @param {string} [props.placeholder='None'] text shown while the value is null
 * @param {import('react').ReactNode} [props.description]
 * @param {import('react').ReactNode} [props.error]
 * @param {boolean} [props.labelHidden]
 * @param {boolean} [props.disabled]
 * @param {'top' | 'bottom' | 'left' | 'right'} [props.side='bottom']
 * @param {string} [props['aria-label']]
 */
export function ColorField({ label, description, error, labelHidden, ...rest }) {
  if (label === undefined || label === null) return <ColorFieldControl {...rest} />;
  return (
    <Field label={label} description={description} error={error} labelHidden={labelHidden} id={rest.id} disabled={rest.disabled}>
      <ColorFieldControl name={typeof label === 'string' ? label : undefined} {...rest} />
    </Field>
  );
}

function ColorFieldControl({
  value,
  onChange,
  onChangeStart,
  onChangeEnd,
  swatches,
  swatchesLabel,
  allowNone = false,
  placeholder = 'None',
  disabled,
  side = 'bottom',
  name,
  id,
  className,
  'aria-label': ariaLabel,
}) {
  const control = useFieldControl({ id, disabled });
  const hex = normalizeHex(value);
  const display = hex ? hex.slice(1).toUpperCase() : placeholder;

  return (
    <Popover
      label={name ?? ariaLabel ?? 'Colour'}
      side={side}
      align="start"
      trigger={
        <button
          type="button"
          {...control}
          aria-label={control['aria-labelledby'] ? undefined : ariaLabel}
          aria-describedby={control['aria-describedby']}
          disabled={control.disabled}
          className={cx(
            'group flex h-8 w-full min-w-0 items-center gap-2 rounded-sm border border-line bg-sunken pl-1 pr-2 text-left text-body text-ink',
            'transition-colors duration-150 hover:border-line-strong aria-expanded:border-accent disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-11',
            className,
          )}
        >
          <span
            aria-hidden="true"
            className={cx('size-6 shrink-0 rounded-xs shadow-hairline ring-1 ring-inset ring-ink/10', !hex && 'bg-checker')}
            style={hex ? { backgroundColor: hex } : undefined}
          />
          <span className={cx('min-w-0 flex-1 truncate font-medium tabular', hex ? 'uppercase' : 'text-ink-subtle')}>{display}</span>
          {/* The hex is the visible value; spell it out for screen readers. */}
          <span className="sr-only">{hex ? `, colour ${hex}` : ', no colour'}</span>
          <ChevronDown aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-ink-subtle transition-transform duration-150 group-aria-expanded:rotate-180" />
        </button>
      }
    >
      <ColorPicker
        value={hex}
        onChange={onChange}
        onChangeStart={onChangeStart}
        onChangeEnd={onChangeEnd}
        swatches={swatches}
        swatchesLabel={swatchesLabel}
        allowNone={allowNone}
      />
    </Popover>
  );
}
