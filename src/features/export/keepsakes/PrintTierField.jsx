import { ChoiceField } from '../components/ChoiceField.jsx';

/**
 * Screen PNG or print-ready files (300 dpi PNG + PDF with bleed). Rendered only when
 * FEATURES.printReadyKeepsakes is on and the format has a print size; at launch the
 * switch is off and this component never mounts.
 * @param {{ value: 'digital'|'print', onChange: (tier: 'digital'|'print') => void, format: object, disabled?: boolean }} props
 */
export function PrintTierField({ value, onChange, format, disabled = false }) {
  const print = format.print;
  return (
    <ChoiceField
      label="File"
      value={value}
      options={[
        { value: 'digital', label: 'Screen PNG' },
        { value: 'print', label: 'Print-ready' },
      ]}
      onChange={onChange}
      description={
        value === 'print'
          ? `300 dpi PNG and PDF, ${print.width} × ${print.height} px with ${format.bleedMm} mm bleed.`
          : `${format.digital.width} × ${format.digital.height} px PNG for screens and home printing.`
      }
      disabled={disabled}
    />
  );
}
