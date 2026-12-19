import { ImagePlus, RotateCcw } from 'lucide-react';
import { Button, VisuallyHidden } from '@/components/common';
import { cn } from '@/utils';

/**
 * Drop feedback while a library motif or an image file is dragged over the
 * canvas: a gold inset frame and one line of guidance.
 * @param {{ active: boolean, garmentName?: string }} props
 */
export function DropIndicator({ active, garmentName }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-2 z-20 rounded-md border-2 border-dashed border-accent transition-opacity duration-150',
        active ? 'opacity-100' : 'opacity-0',
      )}
    >
      <span className="absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-2 rounded-sm bg-raised px-3 py-1.5 text-label font-medium text-ink shadow-float">
        <ImagePlus aria-hidden="true" size={15} strokeWidth={1.75} className="text-accent-text" />
        Drop to place on the {garmentName ?? 'garment'}
      </span>
    </div>
  );
}

/**
 * Screen-reader status for the canvas (selection, view) and a visible,
 * recoverable message when the garment could not be drawn.
 * @param {{ id: string, description: string, error: Error|null, onRetry: () => void, loading: boolean }} props
 */
export function CanvasStatus({ id, description, error, onRetry, loading }) {
  return (
    <>
      <VisuallyHidden>
        <p id={id} aria-live="polite" aria-atomic="true">
          {loading ? 'Preparing the garment.' : description}
        </p>
      </VisuallyHidden>
      {error ? (
        <div role="alert" className="absolute left-1/2 top-1/2 z-20 w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-raised p-5 text-center shadow-pop">
          <p className="type-serif text-heading text-ink">The garment could not be drawn</p>
          <p className="mt-1 text-body text-ink-muted">{error.userMessage ?? 'Something went wrong while rendering.'}</p>
          <Button className="mt-4" variant="secondary" size="sm" icon={RotateCcw} onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : null}
    </>
  );
}
