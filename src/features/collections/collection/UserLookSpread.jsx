import { NotebookPen, SquareArrowOutUpRight } from 'lucide-react';
import { Reveal, Button, Skeleton } from '@/components/common';
import { ProjectPreview } from '@/components/preview';
import { buildProjectUrl } from '@/features/projects';
import { useSavedProject } from '@/features/projects/projects/useSavedProject.js';
import { getGarment } from '@/assets/garments';
import { clsx as cn } from 'clsx';
import { LookCopy } from './LookCopy.jsx';

/**
 * A look from the visitor's collection as a lookbook spread: the design's front view as the
 * plate, its back view beside the copy, and the look's own details.
 *
 * @param {{ meta: object, index: number, onEditDetails: (meta: object) => void }} props
 */
export function UserLookSpread({ meta, index, onEditDetails }) {
  const { project } = useSavedProject(meta);
  const mirrored = index % 2 === 1;
  const number = String(index + 1).padStart(2, '0');
  const headingId = `look-${meta.id}-heading`;
  const garment = getGarment(meta.garmentId)?.name ?? 'Garment';
  const look = project?.look;
  const plate = (view, className) =>
    project ? (
      <ProjectPreview
        project={project}
        view={view}
        width={view === 'front' ? 640 : 360}
        className={cn('rounded-md', className)}
      />
    ) : (
      <Skeleton
        className={cn('aspect-4/5 w-full rounded-md', className)}
        aria-label={`Rendering ${meta.name}`}
      />
    );

  return (
    <Reveal
      as="article"
      id={`look-${meta.id}`}
      aria-labelledby={headingId}
      className="scroll-mt-24 grid gap-8 border-t border-line py-14 first:border-t-0 first:pt-10 md:grid-cols-12 md:first:pt-12 md:gap-10 md:py-20"
    >
      <div className={cn('md:col-span-6', mirrored && 'md:order-2 md:col-start-7')}>
        <div className="bg-dotgrid rounded-lg p-4 md:p-6">{plate('front')}</div>
        <p className="mt-2 text-label text-ink-subtle">Front · {garment}</p>
      </div>
      <div className={cn('grid content-start gap-8 md:col-span-6', mirrored && 'md:order-1')}>
        <LookCopy
          number={number}
          title={meta.name}
          headingId={headingId}
          description={look?.description}
          fabric={look?.fabric}
          details={look?.details}
          season={look?.season ?? meta.look?.season}
        >
          <Button variant="primary" icon={SquareArrowOutUpRight} to={buildProjectUrl(meta.id)}>
            Open in the Atelier
          </Button>
          <Button icon={NotebookPen} onClick={() => onEditDetails(meta)}>
            Edit details
          </Button>
        </LookCopy>
        {project && !look?.description ? (
          <p className="text-body text-ink-subtle">
            No description yet. Add one with Edit details: it appears here and on presentation
            sheets.
          </p>
        ) : null}
        <div className="grid grid-cols-2 items-end gap-4">
          <div>
            <div className="rounded-md bg-sunken p-3">{plate('back')}</div>
            <p className="mt-2 text-label text-ink-subtle">Back</p>
          </div>
          {look?.notes ? (
            <div className="self-start">
              <h4 className="type-eyebrow text-ink-subtle">Notes</h4>
              <p className="mt-2 whitespace-pre-line text-body text-ink-muted">{look.notes}</p>
            </div>
          ) : null}
        </div>
      </div>
    </Reveal>
  );
}
