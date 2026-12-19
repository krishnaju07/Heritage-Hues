import { useId } from 'react';
import { cn } from '@/utils';

/**
 * A small single-choice group drawn as chips (native radios, so arrow keys move between them
 * and the group is announced as one). Chips wrap onto a new line instead of overlapping when
 * the column is narrow.
 *
 * @param {object} props
 * @param {string} props.legend                         accessible group name
 * @param {Array<{ value: string, label: string }>} props.options
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {string} [props.className]
 */
export function GarmentChips({ legend, options, value, onChange, className }) {
  const name = useId();
  return (
    <fieldset className={cn('min-w-0', className)}>
      <legend className="sr-only">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                'inline-flex h-8 cursor-pointer items-center rounded-sm border px-2.5 text-label font-medium transition-colors duration-150 pointer-coarse:h-11 pointer-coarse:px-3',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
                checked
                  ? 'border-primary bg-primary text-primary-fg'
                  : 'border-line-strong bg-surface text-ink-muted hover:border-ink-subtle hover:text-ink',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
