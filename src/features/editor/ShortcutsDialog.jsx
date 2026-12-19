import { Compass } from 'lucide-react';
import { Button, Dialog, Kbd } from '@/components/common';
import { groupShortcuts, shortcutKeys } from './shortcuts.js';

const GROUPS = groupShortcuts();

/**
 * "?" help: every studio shortcut, grouped, with platform key caps (⌘ on
 * Apple, Ctrl elsewhere). Rendered from the same table that binds the keys.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {() => void} [props.onStartTour]  replays the first-visit tour
 */
export function ShortcutsDialog({ open, onClose, onStartTour }) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      eyebrow="Atelier"
      title="Keyboard shortcuts"
      description="Shortcuts pause while you type in a field. Press ? any time to open this list."
      size="lg"
      footer={
        onStartTour ? (
          <Button
            variant="ghost"
            icon={Compass}
            onClick={() => {
              onClose();
              onStartTour();
            }}
          >
            Take the tour again
          </Button>
        ) : null
      }
    >
      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={`shortcut-group-${group.id}`}>
            <h3
              id={`shortcut-group-${group.id}`}
              className="type-eyebrow border-b border-line pb-2 text-ink-subtle"
            >
              {group.label}
            </h3>
            <dl className="mt-1">
              {group.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 border-b border-line/60 py-1.5"
                >
                  <dt className="text-body text-ink">{item.label}</dt>
                  <dd className="flex shrink-0 items-center gap-1">
                    {shortcutKeys(item).map((key, i) => (
                      <Kbd key={`${key}-${i}`}>{key}</Kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
