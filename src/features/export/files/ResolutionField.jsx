import { LIMITS } from '@/constants';
import { ChoiceField } from '../components/ChoiceField.jsx';

const SCALES = Array.from(
  { length: LIMITS.exportScale.max - LIMITS.exportScale.min + 1 },
  (_, index) => LIMITS.exportScale.min + index,
);
const SCALE_OPTIONS = SCALES.map((scale) => ({ value: String(scale), label: `${scale}×` }));

/**
 * Export resolution, 1× to 4×, with the resulting pixel size.
 * @param {{ value: number, onChange: (scale: number) => void, sizeLabel: string, disabled?: boolean }} props
 */
export function ResolutionField({ value, onChange, sizeLabel, disabled = false }) {
  return (
    <ChoiceField
      label="Resolution"
      value={String(value)}
      options={SCALE_OPTIONS}
      onChange={(next) => onChange(Number(next))}
      description={sizeLabel}
      disabled={disabled}
    />
  );
}
