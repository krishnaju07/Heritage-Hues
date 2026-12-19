import { useMemo } from 'react';
import { Slider } from '@/components/common';
import { toDisplayLimit } from '../lib/units.js';

/**
 * Slider bound to a LIMITS entry. Stores document values (fractions, garment
 * units) but shows people percentages, px or degrees. `gesture` wraps a drag
 * in one history entry so a whole drag undoes in one step; double-clicking
 * the track restores the limit's default.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {{ min: number, max: number, step: number }} props.limit
 * @param {'units'|'percent'|'degrees'|'count'|'ratio'} [props.scale]
 * @param {number} props.value                     document value
 * @param {(value: number) => void} props.onChange receives a document value, already clamped
 * @param {{ onChangeStart: () => void, onChangeEnd: () => void }} props.gesture
 * @param {boolean} [props.disabled]
 * @param {string} [props.description]
 */
export function LimitSlider({ label, limit, scale = 'units', value, onChange, gesture, disabled, description }) {
  const display = useMemo(() => toDisplayLimit(limit, scale), [limit, scale]);
  return (
    <Slider
      label={label}
      description={description}
      value={display.toDisplay(value)}
      min={display.min}
      max={display.max}
      step={display.step}
      unit={display.unit}
      resetValue={limit.default === undefined ? undefined : display.toDisplay(limit.default)}
      disabled={disabled}
      onChange={(next) => onChange(display.fromDisplay(next))}
      onChangeStart={gesture.onChangeStart}
      onChangeEnd={gesture.onChangeEnd}
    />
  );
}
