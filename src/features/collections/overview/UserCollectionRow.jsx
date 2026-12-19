import { Link } from 'react-router-dom';
import { ArrowRight, MoreHorizontal, PenLine, Trash2 } from 'lucide-react';
import {
  AjrakhMark,
  Button,
  IconButton,
  Menu,
  MenuItem,
  MenuSeparator,
  Reveal,
} from '@/components/common';
import { SavedProjectPreview } from '@/features/projects';
import { formatRelativeTime } from '@/features/projects/lib/time.js';
import { cn } from '@/utils';
import { collectionLooks, seasonLabel } from '../lib/looks.js';

function Mosaic({ looks, href, name }) {
  if (!looks.length) {
    return (
      <Link
        to={href}
        aria-label={`Open ${name}`}
        className="grid aspect-4/3 place-items-center rounded-lg border border-dashed border-line-strong bg-surface text-accent"
      >
        <span className="grid justify-items-center gap-3">
          <AjrakhMark className="size-16 opacity-50" />
          <span className="text-label text-ink-subtle">No looks yet</span>
        </span>
      </Link>
    );
  }
  const [lead, ...rest] = looks;
  return (
    <Link to={href} aria-label={`Open ${name}`} className="group grid grid-cols-3 gap-3">
      <span
        className={cn(
          'block overflow-hidden rounded-lg border border-line',
          rest.length ? 'col-span-2' : 'col-span-3',
        )}
      >
        <SavedProjectPreview meta={lead} width={420} alt="" />
      </span>
      {rest.length ? (
        <span className="grid content-start gap-3">
          {rest.slice(0, 2).map((meta) => (
            <span key={meta.id} className="block overflow-hidden rounded-md border border-line">
              <SavedProjectPreview meta={meta} width={200} alt="" />
            </span>
          ))}
        </span>
      ) : null}
    </Link>
  );
}

/**
 * A visitor's collection on the Collections page, as an editorial row: a mosaic of its first
 * looks and the collection's name, season, story and actions. Rows alternate sides.
 *
 * @param {object} props
 * @param {object} props.collection
 * @param {Array<object>} props.projects       all ProjectMeta
 * @param {boolean} props.mirrored
 * @param {() => void} props.onEdit
 * @param {() => void} props.onDelete
 */
export function UserCollectionRow({ collection, projects, mirrored, onEdit, onDelete }) {
  const looks = collectionLooks(collection, projects);
  const href = `/collections/${collection.id}`;
  const season = seasonLabel(collection.season);
  const headingId = `collection-${collection.id}`;

  return (
    <Reveal
      as="article"
      aria-labelledby={headingId}
      className="grid gap-6 border-t border-line py-10 md:grid-cols-12 md:gap-10 md:py-14"
    >
      <div className={cn('md:col-span-6', mirrored && 'md:order-2 md:col-start-7')}>
        <Mosaic looks={looks.slice(0, 3)} href={href} name={collection.name} />
      </div>
      <div
        className={cn(
          'flex flex-col justify-center md:col-span-5',
          mirrored ? 'md:order-1 md:col-start-1' : 'md:col-start-8',
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            {season ? <p className="type-eyebrow text-accent-text">{season}</p> : null}
            <h3 id={headingId} className="type-serif mt-2 text-title text-headline">
              <Link
                to={href}
                className="rounded-xs decoration-1 underline-offset-6 hover:underline"
              >
                {collection.name}
              </Link>
            </h3>
          </div>
          <Menu
            label={`Actions for ${collection.name}`}
            align="end"
            trigger={
              <IconButton icon={MoreHorizontal} label={`More actions for ${collection.name}`} />
            }
          >
            <MenuItem icon={PenLine} onSelect={onEdit}>
              Edit name, season and description…
            </MenuItem>
            <MenuSeparator />
            <MenuItem icon={Trash2} tone="danger" onSelect={onDelete}>
              Delete collection…
            </MenuItem>
          </Menu>
        </div>
        {collection.description ? (
          <p className="mt-4 line-clamp-4 max-w-prose whitespace-pre-line text-body text-ink-muted">
            {collection.description}
          </p>
        ) : null}
        <p className="mt-4 text-label text-ink-subtle">
          {looks.length} {looks.length === 1 ? 'look' : 'looks'} · updated{' '}
          {formatRelativeTime(collection.updatedAt)}
        </p>
        <Button className="mt-6 self-start" to={href} iconRight={ArrowRight}>
          Open collection
        </Button>
      </div>
    </Reveal>
  );
}
