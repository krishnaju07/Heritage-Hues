import { Check } from 'lucide-react';
import { cx } from '../internal/cx.js';

const ASPECTS = { square: 'aspect-square', portrait: 'aspect-[4/5]', landscape: 'aspect-[3/2]' };

/**
 * Square preview tile for libraries and pickers (motifs, prints, garments,
 * borders). Hover lifts it 2 px; selected = 2 px primary ring (primary-text
 * tone, so it keeps 3:1 contrast in dark mode) with a Sandstone corner tick;
 * focus shows the focus-token ring. A button with aria-pressed when
 * `selected` is a boolean. Extra props (draggable, onDragStart, onContextMenu,
 * onKeyDown …) pass through, so tiles can be drag sources.
 *
 * @param {object} props
 * @param {string} props.label           accessible name (shown on hover, below, or not at all)
 * @param {string} [props.src]           image URL; otherwise render `children` (e.g. an inline SVG)
 * @param {boolean} [props.selected]
 * @param {'hover' | 'below' | 'none'} [props.showLabel='hover']
 * @param {'square' | 'portrait' | 'landscape'} [props.aspect='square']
 * @param {import('react').ReactNode} [props.badge]     top-left overlay (e.g. Badge "04")
 * @param {boolean} [props.disabled]
 * @param {string} [props.mediaClassName] classes for the tile surface (background, padding)
 * @param {import('react').Ref<HTMLButtonElement>} [props.ref]
 */
export function Thumb({
  label,
  src,
  selected,
  showLabel = 'hover',
  aspect = 'square',
  badge,
  disabled = false,
  className,
  mediaClassName,
  children,
  ...rest
}) {
  if (!label) throw new Error('Thumb needs a `label` (accessible name).');
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={typeof selected === 'boolean' ? selected : undefined}
      disabled={disabled}
      title={showLabel === 'none' ? label : undefined}
      className={cx('group/thumb relative flex min-w-0 flex-col rounded-md text-left disabled:cursor-not-allowed', className)}
      {...rest}
    >
      <span
        className={cx(
          'relative block w-full overflow-hidden rounded-md bg-surface shadow-hairline',
          'transition-[transform,box-shadow] duration-150 ease-out-quint',
          'group-hover/thumb:shadow-panel motion-safe:group-hover/thumb:-translate-y-0.5 group-disabled/thumb:translate-y-0 group-disabled/thumb:opacity-50',
          // Outline with an offset keeps a gap between the 2 px ring and the artwork.
          selected && 'outline-2 outline-offset-2 outline-primary-text',
          ASPECTS[aspect] ?? ASPECTS.square,
          mediaClassName,
        )}
      >
        {src ? (
          <img src={src} alt="" loading="lazy" decoding="async" draggable={false} className="size-full object-cover" />
        ) : (
          children
        )}
        {badge ? <span className="absolute left-1.5 top-1.5">{badge}</span> : null}
        {selected ? (
          <span aria-hidden="true" className="absolute right-0 top-0 size-8 bg-accent [clip-path:polygon(0_0,100%_0,100%_100%)]">
            <Check size={12} strokeWidth={3} className="absolute right-1 top-1 text-accent-fg" />
          </span>
        ) : null}
        {showLabel === 'hover' ? (
          <span
            aria-hidden="true"
            className={cx(
              'pointer-events-none absolute inset-x-0 bottom-0 truncate bg-raised/90 px-2 py-1 text-micro font-medium text-ink',
              'translate-y-full opacity-0 transition-[transform,opacity] duration-150 ease-out-quint',
              'group-hover/thumb:translate-y-0 group-hover/thumb:opacity-100 group-focus-visible/thumb:translate-y-0 group-focus-visible/thumb:opacity-100',
              'pointer-coarse:translate-y-0 pointer-coarse:opacity-100',
            )}
          >
            {label}
          </span>
        ) : null}
      </span>
      {showLabel === 'below' ? (
        <span aria-hidden="true" className="mt-1.5 truncate px-0.5 text-label text-ink-muted transition-colors duration-150 group-hover/thumb:text-ink">
          {label}
        </span>
      ) : null}
    </button>
  );
}
