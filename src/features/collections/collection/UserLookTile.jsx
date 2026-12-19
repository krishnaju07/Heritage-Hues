import { Link } from 'react-router-dom';
import { GripVertical } from 'lucide-react';
import { SavedProjectPreview, buildProjectUrl } from '@/features/projects';
import { getGarment } from '@/assets/garments';
import { clsx as cn } from 'clsx';
import { seasonLabel } from '../lib/looks.js';

/**
 * Grid tile for a look in one of the visitor's collections: preview, number, name, garment and
 * season, the reorder handle (when reordering is possible) and the actions menu.
 *
 * @param {object} props
 * @param {object} props.meta                    ProjectMeta
 * @param {number} props.number                  1-based position in the collection
 * @param {import('react').ReactNode} props.menu
 * @param {object|null} [props.handle]           { onKeyDown, lifted, describedBy } or null when reordering is off
 * @param {boolean} [props.dragging]
 */
export function UserLookTile({ meta, number, menu, handle, dragging = false }) {
  const href = buildProjectUrl(meta.id);
  const headingId = `look-tile-${meta.id}`;
  const lifted = Boolean(handle?.lifted);
  const garment = getGarment(meta.garmentId)?.name ?? 'Garment';
  const season = seasonLabel(meta.look?.season);

  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        'group grid grid-cols-1 gap-3 rounded-md transition-[opacity,transform] duration-200 ease-out-quint',
        dragging && 'opacity-40',
        lifted && 'outline-2 outline-offset-4 outline-accent motion-safe:-translate-y-1',
      )}
    >
      <Link
        to={href}
        tabIndex={-1}
        aria-hidden="true"
        className="block overflow-hidden rounded-md border border-line bg-surface"
      >
        <SavedProjectPreview meta={meta} width={260} alt="" />
      </Link>
      <div className="flex items-start gap-1">
        {handle ? (
          <button
            type="button"
            aria-label={`Reorder ${meta.name}`}
            aria-describedby={handle.describedBy}
            aria-pressed={lifted}
            onKeyDown={handle.onKeyDown}
            className="-ml-1.5 hidden size-8 shrink-0 cursor-grab place-items-center sm:grid rounded-sm text-ink-subtle hover:bg-sunken hover:text-ink active:cursor-grabbing aria-pressed:bg-accent-soft aria-pressed:text-accent-text pointer-coarse:size-11"
          >
            <GripVertical aria-hidden="true" size={16} strokeWidth={1.75} />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="type-serif truncate text-lede">
            <span className="text-ink-subtle tabular">{String(number).padStart(2, '0')}</span>{' '}
            <Link to={href} className="rounded-xs hover:text-primary-text">
              {meta.name}
            </Link>
          </h3>
          <p className="truncate text-label text-ink-subtle">
            {garment}
            {season ? <span className="text-accent-text"> · {season}</span> : null}
          </p>
        </div>
        <div className="-mr-1.5 shrink-0">{menu}</div>
      </div>
    </article>
  );
}
