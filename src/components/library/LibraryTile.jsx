import { useId } from 'react';
import { SOURCE_MIME } from '@/components/canvas';
import { ContextMenu } from '@/components/common';
import { cn } from '@/utils';

/**
 * One library tile: a square (or wide) preview with its name. It is a real
 * button (Enter / Space / click activate) and, when `dragSource` is given, an
 * HTML5 drag source carrying the Source JSON for the canvas. Hover lifts the
 * tile 2 px; the selected tile gets a burgundy ring with a gold corner tick.
 *
 * @param {object} props
 * @param {string} props.name
 * @param {string} [props.detail]          second line (family, archive number…)
 * @param {string} [props.description]     extra accessible description (craft origin)
 * @param {string|null} [props.src]        thumbnail URL; omitted → `preview` or a soft placeholder
 * @param {import('react').ReactNode} [props.preview]  custom preview instead of an <img>
 * @param {'square'|'wide'|'portrait'} [props.shape='square']
 * @param {boolean} [props.selected]
 * @param {boolean} [props.disabled]
 * @param {() => void} props.onActivate
 * @param {object|null} [props.dragSource] Source to drag onto the canvas
 * @param {(event: import('react').DragEvent) => void} [props.onDragStart]
 * @param {(node: Element|null) => void} [props.thumbRef]  lazy-thumbnail observer ref
 * @param {string} [props.actionHint]      what activation does ("Add to garment"), for screen readers
 * @param {import('react').ReactNode} [props.badge]
 * @param {import('react').ReactNode} [props.menu]   MenuItems for the right-click / Shift+F10 menu
 * @param {string} [props.className]
 */
export function LibraryTile({
  name,
  detail,
  description,
  src,
  preview,
  shape = 'square',
  selected = false,
  disabled = false,
  onActivate,
  dragSource = null,
  onDragStart,
  thumbRef,
  actionHint,
  badge,
  menu,
  className,
  ...rest
}) {
  const descriptionId = useId();
  const handleDragStart = (event) => {
    if (!dragSource) return;
    event.dataTransfer.setData(SOURCE_MIME, JSON.stringify(dragSource));
    event.dataTransfer.setData('text/plain', name);
    event.dataTransfer.effectAllowed = 'copy';
    const img = event.currentTarget.querySelector('img');
    if (img?.complete && img.naturalWidth > 0)
      event.dataTransfer.setDragImage(img, img.width / 2, img.height / 2);
    onDragStart?.(event);
  };

  const tile = (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected || undefined}
      aria-label={actionHint ? `${name}. ${actionHint}` : name}
      aria-describedby={description ? descriptionId : undefined}
      draggable={Boolean(dragSource) && !disabled}
      onDragStart={handleDragStart}
      onClick={onActivate}
      className={cn(
        'group relative flex w-full min-w-0 flex-col gap-1.5 rounded-md p-1 text-left',
        'transition-transform duration-150 ease-out-quint hover:-translate-y-0.5 active:translate-y-0',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0',
        'motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        className,
      )}
      {...rest}
    >
      <span
        ref={thumbRef}
        className={cn(
          'relative block w-full overflow-hidden rounded-sm border border-line bg-raised shadow-hairline',
          'transition-shadow duration-150 group-hover:shadow-panel',
          shape === 'square' && 'aspect-square',
          shape === 'wide' && 'aspect-[3/1]',
          shape === 'portrait' && 'aspect-[4/5]',
          selected && 'border-primary ring-2 ring-primary',
        )}
      >
        {preview ??
          (src ? (
            <img
              src={src}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="absolute inset-0 size-full object-contain p-[8%]"
            />
          ) : (
            <span
              aria-hidden
              className="absolute inset-0 animate-pulse bg-sunken motion-reduce:animate-none"
            />
          ))}
        {selected ? (
          <span
            aria-hidden
            className="absolute right-0 top-0 size-0 border-l-10 border-t-10 border-l-transparent border-t-accent"
          />
        ) : null}
        {badge ? <span className="absolute left-1 top-1">{badge}</span> : null}
      </span>
      <span className="min-w-0 px-0.5">
        <span className="line-clamp-2 block text-label font-medium leading-tight text-ink">
          {name}
        </span>
        {detail ? (
          <span className="block truncate text-micro text-ink-subtle">{detail}</span>
        ) : null}
      </span>
      {description ? (
        <span id={descriptionId} className="sr-only">
          {description}
        </span>
      ) : null}
    </button>
  );

  return menu ? (
    <ContextMenu label={`${name} actions`} trigger={tile}>
      {menu}
    </ContextMenu>
  ) : (
    tile
  );
}
