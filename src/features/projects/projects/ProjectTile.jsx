import { Link } from 'react-router-dom';
import { SavedProjectPreview } from './SavedProjectPreview.jsx';
import { getGarment } from '@/assets/garments';
import { formatDate, formatRelativeTime } from '../lib/time.js';
import { buildProjectUrl } from '../lib/studioLinks.js';

/**
 * A saved design: its front-view thumbnail, name, garment and last edit. The picture and the
 * name open the design in the Atelier; `actions` (a menu button) sits beside the name.
 *
 * @param {object} props
 * @param {object} props.project              ProjectMeta
 * @param {import('react').ReactNode} [props.actions]
 * @param {string} [props.caption]            replaces the garment line, e.g. a collection name
 * @param {'h3'|'h4'} [props.headingLevel='h3']
 */
export function ProjectTile({ project, actions, caption, headingLevel = 'h3' }) {
  const Heading = headingLevel;
  const garmentName = getGarment(project.garmentId)?.name ?? 'Garment';
  const href = buildProjectUrl(project.id);
  const edited = formatRelativeTime(project.updatedAt);

  return (
    <article className="group grid grid-cols-1 gap-3" aria-labelledby={`tile-${project.id}`}>
      <Link
        to={href}
        tabIndex={-1}
        aria-hidden="true"
        className="block overflow-hidden rounded-md border border-line bg-surface transition-[border-color,transform] duration-200 ease-out-quint group-hover:-translate-y-0.5 group-hover:border-line-strong"
      >
        <SavedProjectPreview meta={project} view="front" width={280} alt="" />
      </Link>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Heading id={`tile-${project.id}`} className="type-serif truncate text-lede">
            <Link to={href} className="rounded-xs hover:text-primary-text">
              {project.name}
            </Link>
          </Heading>
          <p className="truncate text-label text-ink-subtle">
            {caption ?? garmentName}
            {edited ? (
              <>
                {' · '}
                <time dateTime={project.updatedAt} title={formatDate(project.updatedAt)}>
                  edited {edited}
                </time>
              </>
            ) : null}
          </p>
        </div>
        {actions ? <div className="-mr-1.5 -mt-1 shrink-0">{actions}</div> : null}
      </div>
    </article>
  );
}
