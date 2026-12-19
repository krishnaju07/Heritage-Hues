import { Check, Search } from 'lucide-react';
import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';

/**
 * Popup content of Select: optional search box, grouped options, empty
 * message. Purely presentational; Select owns state and keyboard handling.
 */
export function SelectListbox({
  baseId,
  listboxId,
  groups,
  flat,
  visible,
  selectedIndex,
  activeIndex,
  onActivate,
  onChoose,
  labelledBy,
  ariaLabel,
  search,
}) {
  const optionId = (index) => `${baseId}-option-${index}`;
  const anyVisible = visible.size > 0;
  const indexOf = new Map(flat.map((option, index) => [option, index]));

  return (
    <>
      {search ? (
        <div className="border-b border-line p-1.5">
          <label className="flex h-8 items-center gap-2 rounded-sm border border-transparent bg-sunken px-2.5 has-[input:focus-visible]:border-accent has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-focus/40 pointer-coarse:h-11">
            <Search aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-ink-subtle" />
            <input
              ref={search.inputRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={activeIndex >= 0 && visible.has(activeIndex) ? optionId(activeIndex) : undefined}
              aria-label="Filter options"
              autoComplete="off"
              spellCheck={false}
              value={search.query}
              onChange={(event) => search.onQueryChange(event.target.value)}
              onKeyDown={search.onKeyDown}
              placeholder="Search"
              className="h-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-subtle focus-visible:outline-none"
            />
          </label>
        </div>
      ) : null}
      <div
        id={listboxId}
        role="listbox"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : ariaLabel}
        onMouseDown={(event) => event.preventDefault()}
        className="max-h-[min(20rem,calc(var(--available-height)-3rem))] overflow-y-auto p-1 scrollbar-thin"
      >
        {anyVisible ? null : <p className="px-2 py-3 text-label text-ink-subtle">No matches</p>}
        {groups.map((group) => {
          const shown = group.options.filter((option) => visible.has(indexOf.get(option)));
          if (shown.length === 0) return null;
          const headingId = `${baseId}-${group.key}`;
          return (
            <div key={group.key} role={group.label ? 'group' : 'presentation'} aria-labelledby={group.label ? headingId : undefined}>
              {group.label ? (
                <div id={headingId} className="type-eyebrow px-2 pb-1 pt-2 text-ink-subtle">
                  {group.label}
                </div>
              ) : null}
              {shown.map((option) => {
                const index = indexOf.get(option);
                const isSelected = index === selectedIndex;
                return (
                  <div
                    key={String(option.value)}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    data-active={index === activeIndex ? '' : undefined}
                    onPointerMove={() => !option.disabled && onActivate(index)}
                    onClick={() => onChoose(index)}
                    className={cx(
                      'flex min-h-8 cursor-default select-none items-center gap-2.5 rounded-xs px-2 py-1 text-body text-ink pointer-coarse:min-h-11',
                      'data-[active]:bg-ink/6 aria-disabled:cursor-not-allowed aria-disabled:opacity-45',
                    )}
                  >
                    {option.icon ? renderIcon(option.icon, { size: 15, className: 'shrink-0 text-ink-muted' }) : null}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate">{option.label}</span>
                      {option.description ? <span className="truncate text-label text-ink-subtle">{option.description}</span> : null}
                    </span>
                    <Check aria-hidden="true" size={15} strokeWidth={2} className={cx('shrink-0 text-primary-text', !isSelected && 'invisible')} />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </>
  );
}
