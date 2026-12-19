import { useRef } from 'react';
import { cx } from '../internal/cx.js';
import { usePointerDrag } from './usePointerDrag.js';

const HUE_STOPS = [0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h} 100% 50%)`).join(', ');

/**
 * Hue strip 0…360°. Arrows ±1° (Shift ±10°), PageUp/PageDown ±30°.
 * @param {{ hue: number, onChange: (hue: number) => void, onChangeStart?: () => void, onChangeEnd?: () => void, className?: string }} props
 */
export function HueSlider({ hue, onChange, onChangeStart, onChangeEnd, className }) {
  const keyActiveRef = useRef(false);
  const drag = usePointerDrag({
    onStart: onChangeStart,
    onMove: ({ x }) => onChange(Math.round(x * 360)),
    onEnd: onChangeEnd,
  });

  const onKeyDown = (event) => {
    const amount = event.shiftKey ? 10 : 1;
    const targets = { ArrowRight: hue + amount, ArrowUp: hue + amount, ArrowLeft: hue - amount, ArrowDown: hue - amount, PageUp: hue + 30, PageDown: hue - 30, Home: 0, End: 360 };
    if (!(event.key in targets)) return;
    event.preventDefault();
    if (!keyActiveRef.current) {
      keyActiveRef.current = true;
      onChangeStart?.();
    }
    onChange(Math.min(360, Math.max(0, targets[event.key])));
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
      aria-label="Hue"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(hue)}
      aria-valuetext={`${Math.round(hue)} degrees`}
      onKeyDown={onKeyDown}
      onKeyUp={endKeys}
      onBlur={endKeys}
      {...drag}
      className={cx('relative h-8 w-full cursor-pointer touch-none select-none rounded-full pointer-coarse:h-11', className)}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full shadow-hairline"
        style={{ backgroundImage: `linear-gradient(to right, ${HUE_STOPS})` }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary-fg shadow-float"
        style={{ left: `${(hue / 360) * 100}%`, backgroundColor: `hsl(${hue} 100% 50%)` }}
      />
    </div>
  );
}
