import { Tooltip } from '@/components/common';
import { cn } from '@/utils';

const VIEWS = Object.freeze([
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
]);

/**
 * Front / back view switch: two pressed-state buttons in one group, labelled
 * in words so first-time visitors know what they do. F flips (editor shortcut).
 * @param {{ view: 'front'|'back', onChange: (view: 'front'|'back') => void }} props
 */
export function ViewSwitch({ view, onChange }) {
  return (
    <div role="group" aria-label="Garment view" className="flex items-center gap-0.5 rounded-sm bg-sunken p-0.5">
      {VIEWS.map((option) => {
        const active = view === option.id;
        return (
          <Tooltip key={option.id} content={`${option.label} view`} shortcut="f" describe={false}>
            <button
              type="button"
              aria-pressed={active}
              aria-label={`${option.label} view`}
              onClick={() => (active ? undefined : onChange(option.id))}
              className={cn(
                'h-8 rounded-xs px-2.5 text-label font-medium transition-colors duration-150 pointer-coarse:h-10',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
                active ? 'bg-raised text-ink shadow-hairline' : 'text-ink-muted hover:text-ink active:bg-line',
              )}
            >
              {option.label}
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}
