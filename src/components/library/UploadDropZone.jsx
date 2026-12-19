import { useId, useRef } from 'react';
import { ImageUp, Upload } from 'lucide-react';
import { Button, ProgressBar } from '@/components/common';
import { partitionFiles, useFileDrop } from '@/hooks';
import { cn } from '@/utils';
import { UPLOAD_ACCEPT } from './useLibraryUploads.js';

/**
 * Drop zone + file button for motif uploads (PNG, JPG, WebP, SVG). Shows a
 * determinate progress bar while files are processed one by one.
 *
 * @param {object} props
 * @param {(files: File[]) => void} props.onFiles
 * @param {(rejected: Array<{ file: File }>) => void} props.onReject
 * @param {{ done: number, total: number, name: string } | null} props.progress
 */
export function UploadDropZone({ onFiles, onReject, progress }) {
  const inputRef = useRef(null);
  const hintId = useId();
  const busy = progress !== null;
  const { isOver, dropProps } = useFileDrop({
    accept: UPLOAD_ACCEPT,
    onFiles,
    onReject,
    disabled: busy,
  });

  return (
    <div
      {...dropProps}
      className={cn(
        'rounded-md border border-dashed border-line-strong bg-sunken/60 px-4 py-5 text-center',
        'transition-colors duration-150',
        isOver && 'border-primary bg-primary-soft',
      )}
    >
      {busy ? (
        <div role="status" className="space-y-2 text-left">
          <p className="truncate text-label text-ink">
            Adding {progress.done + 1} of {progress.total}:{' '}
            <span className="text-ink-muted">{progress.name}</span>
          </p>
          <ProgressBar value={progress.done / progress.total} label="Upload progress" hideLabel />
        </div>
      ) : (
        <>
          <ImageUp aria-hidden size={22} strokeWidth={1.5} className="mx-auto text-accent-text" />
          <p className="mt-2 text-body font-medium text-ink">
            {isOver ? 'Drop to add' : 'Drop your artwork here'}
          </p>
          <p id={hintId} className="mt-0.5 text-label text-ink-muted">
            PNG, JPG, WebP or SVG, up to 10 MB. Transparent PNGs and SVGs recolour best.
          </p>
          <Button
            size="sm"
            variant="secondary"
            icon={Upload}
            className="mt-3"
            aria-describedby={hintId}
            onClick={() => inputRef.current?.click()}
          >
            Choose files
          </Button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={UPLOAD_ACCEPT.join(',')}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              // "All files" in the picker bypasses `accept`; sort them the same way as drops.
              const { accepted, rejected } = partitionFiles(
                Array.from(event.target.files ?? []),
                UPLOAD_ACCEPT,
              );
              event.target.value = '';
              if (accepted.length > 0) onFiles(accepted);
              if (rejected.length > 0) onReject(rejected);
            }}
          />
        </>
      )}
    </div>
  );
}
