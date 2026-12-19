import { useId } from 'react';
import { cn } from '@/utils';

/**
 * Radio group laid out as a grid of labelled tiles (fabric textures, stage
 * backgrounds). Native radios give arrow-key navigation; the tile shows the
 * choice with an optional visual (swatch, glyph) above or beside the name.
 *
 * @param {object} props
 * @param {string} props.legend
 * @param {Array<{ value: string, label: string, visual?: import('react').ReactNode, hint?: string }>} props.options
 * @param {string|null} props.value
 * @param {(value: string) => void} props.onChange
 * @param {2|3|4|5} [props.columns]
 * @param {'row'|'stack'} [props.layout]   visual beside the label, or stacked above it
 */
export function ChoiceGrid({ legend, options, value, onChange, columns = 2, layout = 'row' }) {
  const name = useId();
  const cols = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' }[columns];
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-label text-ink-muted">{legend}</legend>
      <div className={cn('grid gap-1', cols)}>
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              title={option.hint}
              className={cn(
                'relative flex min-h-10 cursor-pointer items-center gap-2 rounded-sm border px-2 py-1.5 text-label',
                'transition-colors duration-150 pointer-coarse:min-h-11',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
                layout === 'stack' && 'flex-col justify-center gap-1 px-0.5 text-center text-micro',
                checked
                  ? 'border-primary bg-primary-soft text-primary-text'
                  : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink',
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
              {option.visual}
              <span className="min-w-0 truncate">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
