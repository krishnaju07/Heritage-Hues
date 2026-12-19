import { AlertCircle, Check } from 'lucide-react';
import { Button, ProgressBar } from '@/components/common';

/**
 * Sticky footer of an Export Studio tab: the size summary or the first blocking issue on
 * the left, live progress with step labels and Cancel while exporting, and the actions on
 * the right. The status line is an aria-live region, so progress, success and errors are
 * announced.
 * @param {object} props
 * @param {import('../hooks/useExportJob.js').ExportJobState} props.job
 * @param {() => void} props.onCancel
 * @param {import('react').ReactNode} props.summary          e.g. "2400 × 3000 px · PNG"
 * @param {Array<{ field: string, message: string }>} [props.issues]
 * @param {import('react').ReactNode} props.children         action buttons
 */
export function ExportFooter({ job, onCancel, summary, issues = [], children }) {
  const running = job.status === 'running';
  const issue = issues[0];
  return (
    <footer className="flex shrink-0 flex-col gap-3 border-t border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:px-6">
      <div className="min-w-0 flex-1">
        {running ? (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <ProgressBar
                value={job.progress?.step ?? 0}
                max={job.progress?.total ?? 1}
                label={job.progress?.label ?? 'Exporting'}
              />
            </div>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        ) : issue ? (
          <p className="flex items-start gap-2 text-label text-warning">
            <AlertCircle aria-hidden="true" size={16} strokeWidth={1.75} className="mt-px shrink-0" />
            <span>{issue.message}</span>
          </p>
        ) : job.status === 'done' ? (
          <p className="flex items-center gap-2 text-label text-success">
            <Check aria-hidden="true" size={16} strokeWidth={2} className="shrink-0" />
            <span className="truncate">{job.message}</span>
          </p>
        ) : job.status === 'error' ? (
          <p className="flex items-start gap-2 text-label text-danger">
            <AlertCircle aria-hidden="true" size={16} strokeWidth={1.75} className="mt-px shrink-0" />
            <span>{job.message}</span>
          </p>
        ) : (
          <p className="tabular truncate text-label text-ink-muted">{summary}</p>
        )}
        <p role="status" aria-live="polite" className="sr-only">
          {job.message}
        </p>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2 *:flex-1 sm:*:flex-none">{children}</div>
    </footer>
  );
}
