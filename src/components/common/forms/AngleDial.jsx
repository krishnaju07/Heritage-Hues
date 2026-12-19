import { useId, useRef, useState } from 'react';
import { clamp, toDegrees } from '@/utils';
import { cx } from '../internal/cx.js';
import { NumericInput } from './NumericInput.jsx';
import { normalizeValue } from './numeric.js';
import { useValueGesture } from './useValueGesture.js';

const SIZES = { sm: 32, md: 40 };
const SIZE_CLASSES = { sm: 'size-8', md: 'size-10' };

/**
 * Wrap an angle into [min, min + 360) for full-turn ranges, clamp otherwise.
 * @param {number} degrees
 * @param {number} min
 * @param {number} max
 */
export function fitAngle(degrees, min, max) {
  if (max - min >= 360) {
    const wrapped = (((degrees - min) % 360) + 360) % 360 + min;
    // Keep the top of a symmetric range (180 rather than -180).
    return wrapped === min && max - min === 360 && degrees > min ? max : wrapped;
  }
  return clamp(degrees, min, max);
}

/** Angle of a point around a centre: 0° at 12 o'clock, clockwise positive (canvas convention). */
export function angleFromPoint(cx, cy, x, y) {
  return toDegrees(Math.atan2(x - cx, cy - y));
}

/**
 * Circular rotation control with a numeric field. Drag around the dial
 * (Shift snaps to `snap` degrees), arrows ±step, Shift+arrows and
 * PageUp/PageDown ±snap, Home/End to the limits, double-click resets.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {number} props.value                degrees
 * @param {(value: number) => void} props.onChange
 * @param {() => void} [props.onChangeStart]
 * @param {(value: number) => void} [props.onChangeEnd]
 * @param {number} [props.min=-180] @param {number} [props.max=180] @param {number} [props.step=1]
 * @param {number} [props.snap=15]
 * @param {number} [props.resetValue=0]
 * @param {'sm' | 'md'} [props.size='md']
 * @param {boolean} [props.showInput=true]
 * @param {boolean} [props.hideLabel]
 * @param {boolean} [props.disabled]
 */
export function AngleDial({
  label,
  value,
  onChange,
  onChangeStart,
  onChangeEnd,
  min = -180,
  max = 180,
  step = 1,
  snap = 15,
  resetValue = 0,
  size = 'md',
  showInput = true,
  hideLabel = false,
  disabled = false,
  className,
}) {
  const labelId = useId();
  const dialRef = useRef(null);
  const draggingRef = useRef(false);
  const keyGestureRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const gesture = useValueGesture({ onChange, onChangeStart, onChangeEnd });
  const current = fitAngle(Number.isFinite(value) ? value : 0, min, max);
  const px = SIZES[size] ?? SIZES.md;
  const radius = px / 2;

  const toValue = (raw, coarse) => {
    const snapped = coarse ? Math.round(raw / snap) * snap : raw;
    return normalizeValue(fitAngle(snapped, min, max), { min, max, step: coarse ? 0 : step });
  };

  const valueAt = (event) => {
    const rect = dialRef.current.getBoundingClientRect();
    const angle = angleFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2, event.clientX, event.clientY);
    return toValue(angle, event.shiftKey);
  };

  const onPointerDown = (event) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    draggingRef.current = true;
    setDragging(true);
    gesture.begin();
    gesture.change(valueAt(event));
    dialRef.current?.focus({ preventScroll: true });
  };
  const onPointerMove = (event) => {
    if (draggingRef.current) gesture.change(valueAt(event));
  };
  const finishDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    gesture.end();
  };

  const onKeyDown = (event) => {
    if (disabled) return;
    const amount = event.shiftKey ? snap : step;
    const targets = {
      ArrowRight: current + amount,
      ArrowUp: current + amount,
      ArrowLeft: current - amount,
      ArrowDown: current - amount,
      PageUp: current + snap,
      PageDown: current - snap,
      Home: min,
      End: max,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    keyGestureRef.current = true;
    gesture.set(toValue(targets[event.key], false));
  };
  const finishKeys = () => {
    if (!keyGestureRef.current) return;
    keyGestureRef.current = false;
    gesture.end();
  };

  // Needle and tip in dial coordinates (0° = up).
  const radians = (current * Math.PI) / 180;
  const tipX = radius + Math.sin(radians) * (radius - 6);
  const tipY = radius - Math.cos(radians) * (radius - 6);

  return (
    <div className={cx('flex items-center gap-3', disabled && 'opacity-50', className)}>
      <div
        ref={dialRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-labelledby={labelId}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={current}
        aria-valuetext={`${current} degrees`}
        aria-disabled={disabled || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={finishDrag}
        onKeyDown={onKeyDown}
        onKeyUp={finishKeys}
        onBlur={finishKeys}
        onDoubleClick={() => !disabled && gesture.commit(toValue(resetValue, false))}
        className={cx(
          'relative shrink-0 touch-none select-none rounded-full border border-line-strong bg-sunken transition-[border-color,box-shadow] duration-150',
          disabled ? 'cursor-not-allowed' : 'cursor-grab hover:border-ink-subtle',
          dragging && 'cursor-grabbing border-primary shadow-[0_0_0_4px_var(--color-primary-soft)]',
          SIZE_CLASSES[size] ?? SIZE_CLASSES.md,
          'pointer-coarse:size-11',
        )}
      >
        <svg aria-hidden="true" viewBox={`0 0 ${px} ${px}`} className="absolute inset-0 size-full overflow-visible">
          {[0, 90, 180, 270].map((tick) => {
            const t = (tick * Math.PI) / 180;
            return (
              <line
                key={tick}
                x1={radius + Math.sin(t) * (radius - 1.5)}
                y1={radius - Math.cos(t) * (radius - 1.5)}
                x2={radius + Math.sin(t) * (radius - 4)}
                y2={radius - Math.cos(t) * (radius - 4)}
                className="stroke-line-strong"
                strokeWidth="1"
              />
            );
          })}
          <line x1={radius} y1={radius} x2={tipX} y2={tipY} className="stroke-ink" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx={tipX} cy={tipY} r="2.5" className="fill-primary" />
          <circle cx={radius} cy={radius} r="1.75" className="fill-ink" />
        </svg>
      </div>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span id={labelId} className={cx('text-label text-ink-muted', hideLabel && 'sr-only')}>
          {label}
        </span>
        {showInput ? (
          <NumericInput
            value={current}
            onCommit={(next) => gesture.commit(toValue(next, false))}
            min={max - min >= 360 ? -Infinity : min}
            max={max - min >= 360 ? Infinity : max}
            step={step}
            unit="°"
            disabled={disabled}
            aria-label={`${label} in degrees`}
            className="w-[4.5rem]"
          />
        ) : null}
      </div>
    </div>
  );
}
