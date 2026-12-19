import { EyeOff } from 'lucide-react';
import { Button, Kbd } from '@/components/common';

/**
 * The only chrome left in preview mode: a slim bar to get back to editing.
 * @param {object} props
 * @param {string} props.projectName
 * @param {() => void} props.onExit
 */
export function PreviewBar({ projectName, onExit }) {
  return (
    <div
      role="region"
      aria-label="Preview"
      className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center p-3"
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-3 rounded-lg border border-line bg-raised/90 py-1.5 pl-4 pr-1.5 shadow-float backdrop-blur-md">
        <p className="min-w-0 truncate text-label text-ink-muted">
          <span className="type-eyebrow mr-2 text-accent-text">Preview</span>
          <span className="text-ink">{projectName}</span>
        </p>
        <span className="hidden items-center gap-1 text-micro text-ink-subtle md:flex" aria-hidden>
          <Kbd>P</Kbd> or <Kbd>Esc</Kbd>
        </span>
        <Button size="sm" variant="secondary" icon={EyeOff} onClick={onExit} autoFocus>
          Exit preview
        </Button>
      </div>
    </div>
  );
}
