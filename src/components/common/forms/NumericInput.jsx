import { useState } from 'react';
import { cx } from '../internal/cx.js';
import { formatNumber, normalizeValue, parseNumericInput } from './numeric.js';

/**
 * Compact numeric text box used inside Slider, NumberField and AngleDial.
 * Commits on Enter or blur (clamped and snapped), Escape reverts, ArrowUp /
 * ArrowDown step (Shift ×10). Accepts arithmetic such as "72*2".
 *
 * @param {object} props
 * @param {number} props.value
 * @param {(value: number) => void} props.onCommit
 * @param {number} [props.min] @param {number} [props.max] @param {number} [props.step]
 * @param {(value: number) => string} [props.format]  display text (default: step precision)
 * @param {(text: string) => number} [props.parse]     inverse of format
 * @param {string} [props.unit]  suffix shown inside the box
 * @param {number} [props.largeStep]
 */
export function NumericInput({
  value,
  onCommit,
  min = -Infinity,
  max = Infinity,
  step = 1,
  largeStep,
  format,
  parse,
  unit,
  disabled,
  className,
  inputClassName,
  onKeyDown,
  onFocus,
  onBlur,
  ...rest
}) {
  const [draft, setDraft] = useState(null);
  const display = format ? format(value) : formatNumber(value, step);
  const bounds = { min, max, step };

  const commitText = (text) => {
    const parsed = parse ? parse(text) : parseNumericInput(text);
    if (Number.isFinite(parsed)) {
      const next = normalizeValue(parsed, bounds);
      if (!Object.is(next, value)) onCommit(next);
    }
    setDraft(null);
  };

  const stepBy = (event, direction) => {
    event.preventDefault();
    const base = draft !== null ? (parse ? parse(draft) : parseNumericInput(draft)) : value;
    const amount = event.shiftKey ? (largeStep ?? step * 10) : step;
    const next = normalizeValue((Number.isFinite(base) ? base : value) + direction * amount, bounds);
    setDraft(null);
    if (!Object.is(next, value)) onCommit(next);
  };

  return (
    <span
      className={cx(
        'inline-flex h-7 min-w-0 items-center rounded-xs border border-transparent bg-sunken px-1.5 text-label text-ink transition-colors duration-150',
        'hover:border-line has-[input:focus-visible]:border-accent has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-focus/40 pointer-coarse:h-11',
        disabled && 'opacity-50',
        className,
      )}
    >
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        value={draft ?? display}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => {
          onFocus?.(event);
          event.currentTarget.select();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (draft !== null) commitText(draft);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            if (draft !== null) commitText(draft);
            event.currentTarget.select();
          } else if (event.key === 'Escape' && draft !== null) {
            // Revert without closing the surrounding popover.
            event.preventDefault();
            setDraft(null);
          } else if (event.key === 'ArrowUp') stepBy(event, 1);
          else if (event.key === 'ArrowDown') stepBy(event, -1);
        }}
        className={cx(
          // Fill the box so the whole 32 / 44 px frame is the tap target.
          'h-full w-full min-w-0 bg-transparent text-right tabular outline-none focus-visible:outline-none disabled:cursor-not-allowed',
          inputClassName,
        )}
        {...rest}
      />
      {unit ? (
        <span aria-hidden="true" className="ml-0.5 shrink-0 text-ink-subtle">
          {unit}
        </span>
      ) : null}
    </span>
  );
}
