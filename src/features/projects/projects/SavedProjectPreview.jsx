import { ImageOff } from 'lucide-react';
import { Skeleton } from '@/components/common';
import { ProjectPreview } from '@/components/preview';
import { clsx as cn } from 'clsx';
import { useSavedProject } from './useSavedProject.js';

/**
 * Engine-rendered preview of a saved design, given only its ProjectMeta: loads the document,
 * then hands it to ProjectPreview (which renders lazily and caches by id + updatedAt).
 *
 * @param {object} props
 * @param {{ id: string, name: string, updatedAt: string }} props.meta
 * @param {'front'|'back'} [props.view='front']
 * @param {number} [props.width]     CSS width the preview is shown at
 * @param {string} [props.className]
 * @param {string} [props.alt]
 */
export function SavedProjectPreview({ meta, view = 'front', width, className, alt }) {
  const { project, status } = useSavedProject(meta);
  if (project)
    return (
      <ProjectPreview project={project} view={view} width={width} className={className} alt={alt} />
    );
  const frame = cn('relative aspect-4/5 w-full overflow-hidden bg-sunken', className);
  if (status === 'loading') {
    return (
      <div className={frame}>
        <Skeleton className="absolute inset-0 rounded-none" aria-label={`Loading ${meta.name}`} />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`${meta.name} (preview unavailable)`}
      className={cn(frame, 'grid place-items-center text-ink-subtle')}
    >
      <ImageOff aria-hidden="true" size={20} strokeWidth={1.5} />
    </div>
  );
}
