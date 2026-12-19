import { useId, useRef, useState } from 'react';
import { clamp } from '@/utils';
import { cx } from '../internal/cx.js';
import { NumericInput } from './NumericInput.jsx';
import { formatNumber, normalizeValue } from './numeric.js';
import { useValueGesture } from './useValueGesture.js';

/**
 * Horizontal slider with an inline numeric field (docs/DESIGN_SYSTEM.md:
 * 2 px track, burgundy fill, 14 px ivory thumb).
 *
 * Gestures report `onChangeStart` → `onChange`… → `onChangeEnd` for pointer
 * drags, held arrow keys and typed values, so the store can record one undo
 * step per gesture. Keys: arrows ±step, Shift+arrows and PageUp/PageDown
 * ±largeStep, Home/End min/max. Ranges crossing zero fill from zero.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {number} props.value
 * @param {(value: number) => void} props.onChange
 * @param {number} [props.min=0] @param {number} [props.max=100] @param {number} [props.step=1]
 * @param {number} [props.largeStep]           default step × 10
 * @param {() => void} [props.onChangeStart]
 * @param {(value: number) => void} [props.onChangeEnd]
 * @param {(value: number) => string} [props.format] display text, e.g. v => Math.round(v * 100)
 * @param {(text: string) => number} [props.parse]   inverse of format, e.g. t => Number(t) / 100
 * @param {string} [props.unit]                'px', '%', '°'
 * @param {import('react').ReactNode} [props.description]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.showInput=true]     inline numeric field (else a read-out)
 * @param {boolean} [props.hideLabel]          label for assistive tech only
 * @param {number} [props.origin]              where the fill starts (default 0 or min)
 * @param {number} [props.resetValue]          double-click the track to reset
 */
export function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  onChange,
  onChangeStart,
  onChangeEnd,
  format,
  parse,
  unit,
  description,
  disabled = false,
  showInput = true,
  hideLabel = false,
  origin,
  resetValue,
  className,
}) {
  const ids = useId();
  const labelId = `${ids}-label`;
  const descriptionId = description ? `${ids}-description` : undefined;
  const railRef = useRef(null);
  const thumbRef = useRef(null);
  const draggingRef = useRef(false);
  const keyGestureRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const gesture = useValueGesture({ onChange, onChangeStart, onChangeEnd });

  const bounds = { min, max, step };
  const range = max - min;
  const current = clamp(Number.isFinite(value) ? value : min, min, max);
  const big = largeStep ?? step * 10;
  const ratio = range > 0 ? (current - min) / range : 0;
  const fillFrom = clamp(origin ?? (min < 0 && max > 0 ? 0 : min), min, max);
  const originRatio = range > 0 ? (fillFrom - min) / range : 0;
  const shown = format ? format(current) : formatNumber(current, step);
  const valueText = unit ? `${shown} ${unit}` : shown;

  const valueAt = (clientX) => {
    const rect = railRef.current?.getBoundingClientRect();
    const position = rect && rect.width > 0 ? clamp((clientX - rect.left) / rect.width, 0, 1) : 0;
    return normalizeValue(min + position * range, bounds);
  };

  const onPointerDown = (event) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    draggingRef.current = true;
    setDragging(true);
    gesture.begin();
    gesture.change(valueAt(event.clientX));
    thumbRef.current?.focus({ preventScroll: true });
  };
  const onPointerMove = (event) => {
    if (draggingRef.current) gesture.change(valueAt(event.clientX));
  };
  const finishDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    gesture.end();
  };

  const onKeyDown = (event) => {
    if (disabled) return;
    const amount = event.shiftKey ? big : step;
    const targets = {
      ArrowRight: current + amount,
      ArrowUp: current + amount,
      ArrowLeft: current - amount,
      ArrowDown: current - amount,
      PageUp: current + big,
      PageDown: current - big,
      Home: min,
      End: max,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    keyGestureRef.current = true;
    gesture.set(normalizeValue(targets[event.key], bounds));
  };
  const finishKeys = () => {
    if (!keyGestureRef.current) return;
    keyGestureRef.current = false;
    gesture.end();
  };

  return (
    <div className={cx('grid gap-0.5', disabled && 'opacity-50', className)} data-disabled={disabled ? '' : undefined}>
      <div className={cx('flex min-h-7 items-center justify-between gap-3', hideLabel && !showInput && 'sr-only')}>
        <span id={labelId} className={cx('min-w-0 truncate text-label text-ink-muted', hideLabel && 'sr-only')}>
          {label}
        </span>
        {showInput ? (
          <NumericInput
            value={current}
            onCommit={gesture.commit}
            min={min}
            max={max}
            step={step}
            largeStep={big}
            format={format}
            parse={parse}
            unit={unit}
            disabled={disabled}
            aria-label={`${label} value`}
            className="w-[4.5rem] shrink-0"
          />
        ) : (
          <span className="text-label text-ink tabular">{valueText}</span>
        )}
      </div>
      <div
        className={cx('relative h-6 touch-pan-y select-none pointer-coarse:h-11', disabled ? 'cursor-not-allowed' : 'cursor-pointer', 'group/track')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={finishDrag}
        onDoubleClick={() => {
          if (!disabled && resetValue !== undefined) gesture.commit(normalizeValue(resetValue, bounds));
        }}
      >
        <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-line-strong" />
        <div ref={railRef} className="absolute inset-x-1.75 inset-y-0">
          {originRatio > 0 && originRatio < 1 ? (
            <span aria-hidden="true" className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-line-strong" style={{ left: `${originRatio * 100}%` }} />
          ) : null}
          <div
            aria-hidden="true"
            className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-primary"
            style={{ left: `${Math.min(ratio, originRatio) * 100}%`, width: `${Math.abs(ratio - originRatio) * 100}%` }}
          />
          <div
            ref={thumbRef}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-labelledby={labelId}
            aria-describedby={descriptionId}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={current}
            aria-valuetext={valueText}
            aria-orientation="horizontal"
            aria-disabled={disabled || undefined}
            onKeyDown={onKeyDown}
            onKeyUp={finishKeys}
            onBlur={finishKeys}
            className={cx(
              'absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-primary-fg shadow-hairline',
              'transition-[scale,box-shadow] duration-150 ease-out-quint',
              !disabled && 'group-hover/track:scale-110',
              dragging && 'scale-110 shadow-[0_0_0_5px_var(--color-primary-soft)]',
            )}
            style={{ left: `${ratio * 100}%` }}
          />
        </div>
      </div>
      {description ? (
        <p id={descriptionId} className="text-label text-ink-subtle">
          {description}
        </p>
      ) : null}
    </div>
  );
}
