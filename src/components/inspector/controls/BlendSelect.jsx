import { Select } from '@/components/common';
import { BLEND_MODES } from '@/constants';

const OPTIONS = BLEND_MODES.map((mode) => ({ value: mode.id, label: mode.label }));

/**
 * Blend mode chooser over BLEND_MODES.
 * @param {{ value: string, onChange: (blend: string) => void, disabled?: boolean, label?: string }} props
 */
export function BlendSelect({ value, onChange, disabled, label = 'Blend' }) {
  return <Select label={label} value={value} options={OPTIONS} onChange={onChange} disabled={disabled} />;
}
