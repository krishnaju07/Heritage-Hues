import { useEffect, useState } from 'react';
import { CloudCheck, CloudOff, RotateCcw, TriangleAlert } from 'lucide-react';
import { Spinner, Tooltip } from '@/components/common';
import { cn } from '@/utils';

const MINUTE = 60_000;

/** Live-region text per status: announced on change only (idle says nothing). */
const ANNOUNCEMENTS = {
  saving: () => 'Saving…',
  saved: (persistent) => (persistent ? 'All changes saved' : 'Saved for this tab only'),
  error: () => 'Could not save your changes',
};

/**
 * "Saved just now" / "Saved 5 min ago" / "Saved at 14:05".
 * @param {string|number|null} savedAt
 * @param {number} now
 */
export function describeSavedAt(savedAt, now = Date.now()) {
  const time = typeof savedAt === 'number' ? savedAt : Date.parse(savedAt ?? '');
  if (!Number.isFinite(time)) return 'Saved';
  const age = Math.max(0, now - time);
  if (age < MINUTE) return 'Saved just now';
  if (age < 60 * MINUTE) return `Saved ${Math.floor(age / MINUTE)} min ago`;
  const date = new Date(time);
  return `Saved at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

/** Re-renders every 30 s so relative times stay honest. */
function useNow(active) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

/**
 * Autosave status for the studio top bar. The visible text ticks with time;
 * the live region announces only real status changes (saving, saved, failed).
 *
 * @param {object} props
 * @param {'idle'|'saving'|'saved'|'error'} props.status
 * @param {string|number|null} [props.savedAt]
 * @param {boolean} [props.persistent=true]  false when storage fell back to memory (private browsing)
 * @param {() => void} [props.onRetry]       shown as "Retry" when saving failed
 * @param {boolean} [props.compact]          icon only (phones); text moves to the tooltip
 */
export function SaveStatus({
  status,
  savedAt = null,
  persistent = true,
  onRetry,
  compact = false,
}) {
  const now = useNow(status === 'saved');
  const announcement = ANNOUNCEMENTS[status]?.(persistent) ?? '';

  let icon;
  let text;
  let tone = 'text-ink-subtle';
  if (status === 'saving') {
    icon = <Spinner size="xs" />;
    text = 'Saving…';
  } else if (status === 'error') {
    icon = <TriangleAlert aria-hidden size={15} strokeWidth={1.75} />;
    text = 'Couldn’t save';
    tone = 'text-danger';
  } else if (!persistent) {
    icon = <CloudOff aria-hidden size={15} strokeWidth={1.75} />;
    text = 'Saved for this tab';
    tone = 'text-warning';
  } else {
    icon = <CloudCheck aria-hidden size={15} strokeWidth={1.75} />;
    text = status === 'saved' ? describeSavedAt(savedAt, now) : 'Saved';
  }

  const explanation = !persistent
    ? 'This browser is not keeping data (private browsing?). Export your design to keep it.'
    : 'Designs save automatically in this browser.';

  return (
    <div className="flex min-w-0 items-center gap-1">
      <Tooltip content={compact ? `${text}. ${explanation}` : explanation} side="bottom">
        <span
          tabIndex={0}
          className={cn(
            'inline-flex h-8 min-w-0 items-center gap-1.5 rounded-sm px-1.5 text-label',
            'focus-visible:outline-2 focus-visible:outline-focus',
            tone,
          )}
        >
          {icon}
          <span className={cn('tabular truncate whitespace-nowrap', compact && 'sr-only')}>
            {text}
          </span>
        </span>
      </Tooltip>
      {status === 'error' && onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-sm px-2 text-label font-medium text-danger',
            'hover:bg-danger-soft active:bg-danger-soft focus-visible:outline-2 focus-visible:outline-focus',
            'pointer-coarse:h-11',
          )}
        >
          <RotateCcw aria-hidden size={14} strokeWidth={1.75} />
          Retry
        </button>
      ) : null}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
