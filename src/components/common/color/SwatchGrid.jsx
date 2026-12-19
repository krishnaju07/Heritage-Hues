import { Ban, Check } from 'lucide-react';
import { cx } from '../internal/cx.js';
import { describeColor, isLightColor, normalizeHex } from './colorMath.js';

/**
 * Row of colour chips (32 px targets). Selected chip shows a check whose ink
 * flips with the chip's lightness.
 *
 * @param {object} props
 * @param {string} props.label           group name ('Palette', 'Recent')
 * @param {string[]} props.colors
 * @param {string | null} props.value
 * @param {(hex: string | null) => void} props.onSelect
 * @param {boolean} [props.allowNone]   leading "No colour" chip
 */
export function SwatchGrid({ label, colors, value, onSelect, allowNone = false, className }) {
  const current = normalizeHex(value);
  const unique = Array.from(new Set(colors.map(normalizeHex).filter(Boolean)));
  if (unique.length === 0 && !allowNone) return null;

  return (
    <div role="group" aria-label={label} className={cx('grid gap-1.5', className)}>
      <p className="type-eyebrow text-ink-subtle" aria-hidden="true">
        {label}
      </p>
      <div className="-mx-1 flex flex-wrap">
        {allowNone ? (
          <SwatchButton label="No colour" selected={value === null} onClick={() => onSelect(null)}>
            <span className="flex size-6 items-center justify-center rounded-xs border border-line-strong bg-surface text-ink-subtle">
              <Ban aria-hidden="true" size={14} strokeWidth={1.75} />
            </span>
          </SwatchButton>
        ) : null}
        {unique.map((color) => (
          <SwatchButton key={color} label={describeColor(color)} selected={color === current} onClick={() => onSelect(color)}>
            <span
              className="flex size-6 items-center justify-center rounded-xs shadow-hairline ring-1 ring-inset ring-ink/10"
              style={{ backgroundColor: color }}
            >
              {color === current ? (
                <Check aria-hidden="true" size={14} strokeWidth={2.5} className={isLightColor(color) ? 'text-accent-fg' : 'text-primary-fg'} />
              ) : null}
            </span>
          </SwatchButton>
        ))}
      </div>
    </div>
  );
}

function SwatchButton({ label, selected, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onClick={onClick}
      className={cx(
        'flex size-8 items-center justify-center rounded-sm transition-[background-color,transform] duration-150 hover:bg-ink/6 motion-safe:active:scale-95 pointer-coarse:size-11',
        selected && 'bg-ink/6',
      )}
    >
      {children}
    </button>
  );
}
