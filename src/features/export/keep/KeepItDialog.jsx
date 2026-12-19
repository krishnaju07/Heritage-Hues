import { useMemo } from 'react';
import { AlertCircle, Download, FileText } from 'lucide-react';
import { DOOR_MARK } from '@/assets/brand';
import { getGarment, isFrame } from '@/assets/garments';
import { getKeepsakeFormat } from '@/assets/keepsakes';
import { Button, Dialog, ProgressBar, Skeleton } from '@/components/common';
import { BRAND, FEATURES } from '@/config/brand.js';
import { downloadBlob, exportFrame } from '@/engine/export';
import { createResolvers } from '@/engine/motif';
import { useLibraryStore, useProjectStore } from '@/stores';
import { useExportJob } from '../hooks/useExportJob.js';
import { usePreviewRender } from '../hooks/usePreviewRender.js';

/** Printed on every downloaded keepsake, near the Nilaya Creative mark (client copy). */
export const KEEPSAKE_SIGNATURE = Object.freeze({ text: BRAND.keepsakeSignature, mark: DOOR_MARK });

/**
 * "Bookmark · 600 × 1800 px": the keepsake and the exact pixels of its download.
 * @param {object|null} format  KeepsakeFormat
 */
export function keepsakeSizeLine(format) {
  if (!format?.digital) return '';
  return `${format.name} · ${format.digital.width} × ${format.digital.height} px`;
}

function useFrameResolvers() {
  const assets = useLibraryStore((s) => s.assets);
  return useMemo(() => {
    const byId = new Map((Array.isArray(assets) ? assets : []).map((a) => [a.id, a]));
    return createResolvers({ getAsset: (id) => byId.get(id) ?? null });
  }, [assets]);
}

/** The keepsake at its true aspect, rendered through exportFrame exactly as it downloads. */
function Preview({ render, format }) {
  const preview = usePreviewRender(render, 'keepsake', { delay: 60 });
  const { width, height } = format.digital;
  const ratio = `${width} / ${height}`;
  return (
    <div className="flex h-[min(46dvh,26rem)] items-center justify-center rounded-md bg-sunken p-4">
      {preview.url ? (
        <img
          src={preview.url}
          alt={`Preview of your ${format.name.toLowerCase()}`}
          // No width / height attributes: with auto sizes the max-* limits keep the true aspect.
          className="max-h-full max-w-full rounded-xs shadow-pop"
          data-keepsake-preview
        />
      ) : preview.status === 'error' ? (
        <p className="flex items-start gap-2 text-label text-danger">
          <AlertCircle aria-hidden size={16} strokeWidth={1.75} className="mt-px shrink-0" />
          {preview.error}
        </p>
      ) : (
        <Skeleton className="h-full max-w-full" style={{ aspectRatio: ratio }} aria-label="Drawing the preview" />
      )}
    </div>
  );
}

function KeepItBody({ project, garment, format, onClose }) {
  const resolvers = useFrameResolvers();
  const job = useExportJob();
  const running = job.isRunning;
  const request = (tier) => ({
    project,
    garment,
    viewId: 'front',
    formatId: format.id,
    tier,
    signature: KEEPSAKE_SIGNATURE,
  });
  const renderPreview = ({ signal }) => exportFrame(request('digital'), { resolvers, signal });

  const download = (tier) =>
    job.run(
      async ({ signal, onProgress }) => {
        const result = await exportFrame(request(tier), { resolvers, onProgress, signal });
        downloadBlob(result.blob, result.fileName);
        if (tier === 'print' && result.pdf) downloadBlob(result.pdf, result.pdfFileName);
        return result;
      },
      {
        startLabel: 'Preparing your keepsake',
        success: (result) => `Your ${format.name.toLowerCase()} is downloading: ${result.fileName}`,
        failure: 'Your keepsake could not be made. Please try again.',
      },
    );

  return (
    <div className="grid gap-4">
      <Preview render={renderPreview} format={format} />
      <p className="tabular text-center text-label text-ink-muted" data-keepsake-size>
        {keepsakeSizeLine(format)}
      </p>
      <p className="type-serif text-center text-lede italic text-headline" data-keepsake-signature>
        {BRAND.keepsakeSignature}
      </p>
      <div className="grid gap-2">
        {running ? (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <ProgressBar
                value={job.state.progress?.step ?? 0}
                max={job.state.progress?.total ?? 1}
                label={job.state.progress?.label ?? 'Preparing your keepsake'}
              />
            </div>
            <Button variant="ghost" size="sm" onClick={job.cancel}>
              Cancel
            </Button>
          </div>
        ) : (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={onClose}>
              Keep designing
            </Button>
            {FEATURES.printReadyKeepsakes && format.print ? (
              <Button variant="secondary" icon={FileText} onClick={() => download('print')}>
                Print-ready PDF
              </Button>
            ) : null}
            <Button variant="primary" icon={Download} onClick={() => download('digital')}>
              Download PNG
            </Button>
          </div>
        )}
        {job.state.status === 'error' ? (
          <p className="flex items-start gap-2 text-label text-danger">
            <AlertCircle aria-hidden size={16} strokeWidth={1.75} className="mt-px shrink-0" />
            {job.state.message}
          </p>
        ) : null}
        <p role="status" aria-live="polite" className="sr-only">
          {job.state.message}
        </p>
      </div>
    </div>
  );
}

/**
 * "Keep it" (docs/EXPERIENCE.md §0, §3): the open keepsake frame at its true
 * aspect, its exact download size, the keepsake signature and Download PNG
 * (exportFrame, digital tier, signed), with progress, Cancel and a toast.
 * Closing the dialog cancels a running download.
 * @param {{ open: boolean, onClose: () => void }} props
 */
export function KeepItDialog({ open, onClose }) {
  const project = useProjectStore((s) => s.project);
  const garment = getGarment(project?.garmentId);
  const format = isFrame(garment) ? getKeepsakeFormat(garment.keepsakeFormatId) : null;
  const ready = Boolean(project && garment && format?.digital);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      eyebrow="Keep it"
      title={ready ? project.name : 'Nothing to keep yet'}
      size="md"
    >
      {ready ? (
        <KeepItBody project={project} garment={garment} format={format} onClose={onClose} />
      ) : (
        <p className="text-body text-ink-muted">Open a keepsake frame in the Atelier to keep it.</p>
      )}
    </Dialog>
  );
}
