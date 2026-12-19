import { RotateCcw } from 'lucide-react';
import { Button, Skeleton, Spinner } from '@/components/common';
import { cn } from '@/utils';

/**
 * The large preview on the right of the Export Studio: the render sits on the workspace
 * like a lookbook plate, fitted to the space at its true proportion. A skeleton holds the
 * shape until the first render; later renders keep the last image on screen with a quiet
 * "Updating" badge, so the plate never flashes.
 * @param {object} props
 * @param {import('../hooks/usePreviewRender.js').PreviewState} props.preview
 * @param {string} props.alt                 describes what will be exported
 * @param {number} props.aspect              width / height of the output
 * @param {boolean} [props.transparent]      show a checkerboard behind the image
 * @param {'image'|'tile'} [props.mode]      'tile' repeats the image 3 × 3 to show the seamless repeat
 * @param {import('react').ReactNode} [props.caption]
 * @param {() => void} [props.onRetry]
 * @param {string} [props.className]
 */
export function PreviewStage({ preview, alt, aspect, transparent = false, mode = 'image', caption, onRetry, className }) {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const hasImage = Boolean(preview.url);
  const updating = hasImage && preview.status === 'loading';
  return (
    <figure className={cn('bg-dotgrid flex min-h-0 min-w-0 flex-1 flex-col items-center gap-4 p-5 sm:p-8 lg:p-10', className)}>
      <div className="relative min-h-0 w-full flex-1 [container-type:size]">
        <div
          className={cn(
            'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xs shadow-float',
            transparent ? 'bg-checker' : 'bg-raised',
          )}
          style={{ aspectRatio: String(safeAspect), width: `min(100cqw, calc(100cqh * ${safeAspect}))` }}
        >
          {hasImage && mode === 'image' && (
            <img
              src={preview.url}
              alt={alt}
              width={preview.width || undefined}
              height={preview.height || undefined}
              className={cn('size-full object-contain transition-opacity duration-200', updating && 'opacity-70')}
            />
          )}
          {hasImage && mode === 'tile' && (
            <div
              role="img"
              aria-label={alt}
              className={cn('size-full transition-opacity duration-200', updating && 'opacity-70')}
              style={{ backgroundImage: `url("${preview.url}")`, backgroundSize: '33.333% 33.333%', backgroundRepeat: 'repeat' }}
            >
              <span aria-hidden="true" className="absolute top-1/3 left-1/3 size-1/3 outline-1 outline-offset-0 outline-dashed outline-accent" />
            </div>
          )}
          {!hasImage && preview.status !== 'error' && <Skeleton className="size-full rounded-none" />}
          {preview.status === 'error' && !hasImage && (
            <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="text-body text-ink-muted">{preview.error}</p>
              {onRetry && (
                <Button variant="secondary" size="sm" icon={RotateCcw} onClick={onRetry}>
                  Try again
                </Button>
              )}
            </div>
          )}
          {updating && (
            <span className="absolute top-2 right-2 flex items-center gap-1.5 rounded-sm bg-raised/90 px-2 py-1 text-micro text-ink-muted shadow-hairline">
              <Spinner size="sm" />
              Updating
            </span>
          )}
        </div>
      </div>
      {caption && <figcaption className="tabular shrink-0 text-center text-label text-ink-muted">{caption}</figcaption>}
    </figure>
  );
}
