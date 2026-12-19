import { Field, SegmentedControl } from '@/components/common';

/**
 * A labelled segmented choice: the kit's Field (visible label + description, wired by id)
 * around its SegmentedControl, which reads the label from the Field.
 * @param {{ label: string, description?: import('react').ReactNode, value: string, onChange: (value: string) => void,
 *           options: Array<{ value: string, label: string, disabled?: boolean }>, disabled?: boolean }} props
 */
export function ChoiceField({ label, description, value, onChange, options, disabled = false }) {
  return (
    <Field label={label} description={description} disabled={disabled}>
      <SegmentedControl value={value} onChange={onChange} options={options} disabled={disabled} fullWidth />
    </Field>
  );
}
