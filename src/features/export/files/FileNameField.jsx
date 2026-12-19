import { TextField } from '@/components/common';

/**
 * File name for the download. People type freely; the name actually used (sanitised to
 * lowercase kebab-case) is shown underneath, so nothing surprising lands in Downloads.
 * Leaving it empty returns to the generated name.
 * @param {{ value: string, placeholder: string, resolved: string, extension: string,
 *           onChange: (value: string) => void, disabled?: boolean }} props
 */
export function FileNameField({ value, placeholder, resolved, extension, onChange, disabled = false }) {
  return (
    <TextField
      label="File name"
      value={value}
      placeholder={placeholder}
      maxLength={120}
      spellCheck={false}
      autoComplete="off"
      description={`Saved as ${resolved}.${extension}`}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
    />
  );
}
