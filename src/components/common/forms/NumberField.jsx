import { useId, useRef } from 'react';
import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';
import { formatNumber, normalizeValue, parseNumericInput } from './numeric.js';
import { useValueGesture } from './useValueGesture.js';
import { NumericInput } from './NumericInput.jsx';

/** Pointer travel (px) per step while scrubbing. */
const PX_PER_STEP = 2;
const DRAG_THRESHOLD = 3;

/**
 * Compact number box (X, Y, W, H, gaps) with a scrubbable label: drag the
 * label sideways to change the value (Shift ×10, Alt ×0.1), click it to type.
 * ArrowUp/Down step, values clamp to min/max and snap to step.
 *
 * @param {object} props
 * @param {string} props.label          short visible label ('W') — also the accessible name unless `aria-label`
 * @param {number} props.value
 * @param {(value: number) => void} props.onChange
 * @param {() => void} [props.onChangeStart]
 * @param {(value: number) => void} [props.onChangeEnd]
 * @param {number} [props.min] @param {number} [props.max] @param {number} [props.step=1]
 * @param {string} [props.unit]
 * @param {import('react').ElementType} [props.icon]  shown instead of the label text
 * @param {(value: number) => string} [props.format] @param {(text: string) => number} [props.parse]
 * @param {boolean} [props.disabled]
 * @param {string} [props['aria-label']] full name when the label is an abbreviation ('Width')
 */
export function NumberField({
  label,
  value,
  onChange,
  onChangeStart,
  onChangeEnd,
  min = -Infinity,
  max = Infinity,
  step = 1,
  unit,
  icon,
  format,
  parse,
  disabled = false,
  className,
  'aria-label': ariaLabel,
}) {
  const inputId = useId();
  const scrubRef = useRef(null);
  const gesture = useValueGesture({ onChange, onChangeStart, onChangeEnd });
  const current = Number.isFinite(value) ? value : 0;
  const bounds = { min, max, step };
  const name = ariaLabel ?? label;

  const onPointerDown = (event) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    scrubRef.current = { startX: event.clientX, startValue: current, moved: false };
  };
  const onPointerMove = (event) => {
    const scrub = scrubRef.current;
    if (!scrub) return;
    const dx = event.clientX - scrub.startX;
    if (!scrub.moved && Math.abs(dx) < DRAG_THRESHOLD) return;
    scrub.moved = true;
    const multiplier = event.shiftKey ? 10 : event.altKey ? 0.1 : 1;
    const steps = Math.round(dx / PX_PER_STEP);
    gesture.change(normalizeValue(scrub.startValue + steps * step * multiplier, { ...bounds, step: step * Math.min(1, multiplier) }));
  };
  const onPointerUp = () => {
    const scrub = scrubRef.current;
    scrubRef.current = null;
    if (!scrub) return;
    if (scrub.moved) gesture.end();
    else document.getElementById(inputId)?.focus();
  };

  return (
    <div
      className={cx(
        'group inline-flex h-8 min-w-0 items-center rounded-sm border border-line bg-sunken text-label text-ink transition-colors duration-150 hover:border-line-strong pointer-coarse:h-11',
        'has-[input:focus-visible]:border-accent has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-focus/40',
        disabled && 'opacity-50',
        className,
      )}
    >
      <span
        aria-hidden="true"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        title={disabled ? undefined : 'Drag to adjust'}
        className={cx(
          'flex h-full min-w-7 shrink-0 select-none items-center justify-center pl-2 pr-1 font-medium text-ink-subtle touch-none',
          disabled ? 'cursor-not-allowed' : 'cursor-ew-resize hover:text-ink',
        )}
      >
        {icon ? renderIcon(icon, { size: 14 }) : label}
      </span>
      <NumericInput
        id={inputId}
        value={current}
        onCommit={gesture.commit}
        min={min}
        max={max}
        step={step}
        format={format ?? ((v) => formatNumber(v, step))}
        parse={parse ?? parseNumericInput}
        unit={unit}
        disabled={disabled}
        role="spinbutton"
        aria-label={name}
        aria-valuenow={current}
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuetext={unit ? `${formatNumber(current, step)} ${unit}` : undefined}
        className="h-full min-w-0 flex-1 border-0 bg-transparent pr-2 hover:border-0 has-[input:focus-visible]:outline-0 pointer-coarse:h-full"
        inputClassName="text-left"
      />
    </div>
  );
}
