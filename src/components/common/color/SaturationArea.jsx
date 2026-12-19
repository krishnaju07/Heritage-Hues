import { useRef } from 'react';
import { clamp } from '@/utils';
import { cx } from '../internal/cx.js';
import { usePointerDrag } from './usePointerDrag.js';

/**
 * Saturation (x) × brightness (y) plane for one hue. Drag or use arrows
 * (Shift for 10 % steps); left/right change saturation, up/down brightness.
 *
 * @param {object} props
 * @param {number} props.hue  0…360
 * @param {number} props.saturation 0…1
 * @param {number} props.brightness 0…1
 * @param {(next: { s: number, v: number }) => void} props.onChange
 * @param {() => void} [props.onChangeStart]
 * @param {() => void} [props.onChangeEnd]
 * @param {string} props.color current colour (thumb fill)
 */
export function SaturationArea({ hue, saturation, brightness, onChange, onChangeStart, onChangeEnd, color, className }) {
  const keyActiveRef = useRef(false);
  const drag = usePointerDrag({
    onStart: onChangeStart,
    onMove: ({ x, y }) => onChange({ s: x, v: 1 - y }),
    onEnd: onChangeEnd,
  });

  const onKeyDown = (event) => {
    const amount = event.shiftKey ? 0.1 : 0.01;
    const deltas = { ArrowLeft: [-amount, 0], ArrowRight: [amount, 0], ArrowUp: [0, amount], ArrowDown: [0, -amount] };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    if (!keyActiveRef.current) {
      keyActiveRef.current = true;
      onChangeStart?.();
    }
    onChange({ s: clamp(saturation + delta[0], 0, 1), v: clamp(brightness + delta[1], 0, 1) });
  };
  const endKeys = () => {
    if (!keyActiveRef.current) return;
    keyActiveRef.current = false;
    onChangeEnd?.();
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Saturation and brightness"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(saturation * 100)}
      aria-valuetext={`Saturation ${Math.round(saturation * 100)}%, brightness ${Math.round(brightness * 100)}%`}
      onKeyDown={onKeyDown}
      onKeyUp={endKeys}
      onBlur={endKeys}
      {...drag}
      className={cx('relative h-36 w-full cursor-crosshair touch-none select-none rounded-sm shadow-hairline', className)}
      style={{
        backgroundColor: `hsl(${hue} 100% 50%)`,
        // Colour-picker artwork: white → hue horizontally, transparent → black vertically.
        backgroundImage: 'linear-gradient(to top, black, transparent), linear-gradient(to right, white, transparent)',
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary-fg shadow-float"
        style={{ left: `${saturation * 100}%`, top: `${(1 - brightness) * 100}%`, backgroundColor: color }}
      />
    </div>
  );
}
