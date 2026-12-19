import { clsx as cn } from 'clsx';

/**
 * Worth showing only when a season actually narrows the list: at least one season is in use
 * and it does not already cover every look.
 * @param {Array<{ id: string, count: number }>} chips  first chip is "All seasons"
 */
export function hasUsefulSeasonFilter(chips) {
  if (chips.length < 2) return false;
  return !(chips.length === 2 && chips[1].count === chips[0].count);
}

/**
 * Season filter as a row of toggle buttons ("All seasons", "Spring / Summer" …) with counts.
 * @param {{ chips: Array<{ id: string, label: string, count: number }>, value: string, onChange: (id: string) => void }} props
 */
export function SeasonChips({ chips, value, onChange }) {
  if (!hasUsefulSeasonFilter(chips)) return null;
  return (
    <div role="group" aria-label="Filter by season" className="flex flex-wrap gap-2">
      {chips.map((chip) => {
        const active = chip.id === value;
        return (
          <button
            key={chip.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(chip.id)}
            className={cn(
              'inline-flex h-8 items-center gap-2 rounded-full border px-3 text-label font-medium transition-colors duration-150 pointer-coarse:h-11',
              active
                ? 'border-primary bg-primary text-primary-fg'
                : 'border-line-strong bg-surface text-ink-muted hover:border-ink-subtle hover:text-ink',
            )}
          >
            {chip.label}
            <span className={cn('tabular', active ? 'text-primary-fg/80' : 'text-ink-subtle')}>
              {chip.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
