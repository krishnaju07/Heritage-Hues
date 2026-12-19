import { useRef } from 'react';
import { Tooltip } from '@/components/common';
import { cn } from '@/utils';
import { LIBRARY_TABS } from './libraryTabs.js';

/** Hairline separators after these tabs group the rail: garment · motifs · finishes · yours. */
const GROUP_ENDS = new Set(['garments', 'geometric', 'textures']);

/**
 * Narrow icon rail that switches library sections. Each button toggles the
 * library panel: pressing the open section collapses the panel, any other
 * opens it on that section. Up/Down (and Home/End) move between buttons.
 *
 * @param {object} props
 * @param {string} props.activeTab       editorStore.libraryTab
 * @param {boolean} props.panelOpen      library panel visible
 * @param {(tabId: string) => void} props.onSelect
 * @param {string} [props.panelId]       id of the library panel (aria-controls)
 * @param {ReadonlyArray<{ id: string, label: string, icon: import('react').ComponentType<any> }>} [props.tabs]
 *   rail sections (default LIBRARY_TABS; the frame studio passes its building blocks)
 * @param {ReadonlySet<string>} [props.groupEnds] tab ids followed by a hairline separator
 * @param {import('react').ReactNode} [props.footer]  extra rail buttons (bottom)
 * @param {string} [props.className]
 */
export function LibraryRail({
  activeTab,
  panelOpen,
  onSelect,
  panelId,
  footer,
  className,
  tabs = LIBRARY_TABS,
  groupEnds = GROUP_ENDS,
}) {
  const listRef = useRef(null);

  const onKeyDown = (event) => {
    const buttons = Array.from(listRef.current?.querySelectorAll('button[data-rail-tab]') ?? []);
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    const move = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: buttons.length - 1 }[
      event.key
    ];
    if (move === undefined) return;
    event.preventDefault();
    buttons[(move + buttons.length) % buttons.length]?.focus();
  };

  return (
    <nav
      aria-label="Library sections"
      // The coach mark points at the open panel; with it collapsed, at the rail.
      data-coach={panelOpen ? undefined : 'library'}
      className={cn(
        'flex h-full w-rail shrink-0 flex-col items-center border-r border-line bg-surface py-2',
        className,
      )}
    >
      <ul ref={listRef} className="flex flex-col items-center gap-1" onKeyDown={onKeyDown}>
        {tabs.map(({ id, label, icon: Icon }) => {
          const pressed = panelOpen && activeTab === id;
          return (
            <li
              key={id}
              className={cn(
                'flex flex-col items-center',
                groupEnds.has(id) && 'mb-1 border-b border-line pb-2',
              )}
            >
              <Tooltip content={label} side="right" describe={false}>
                <button
                  type="button"
                  data-rail-tab={id}
                  data-coach={`rail-${id}`}
                  aria-label={label}
                  aria-pressed={pressed}
                  aria-controls={panelOpen ? panelId : undefined}
                  onClick={() => onSelect(id)}
                  className={cn(
                    'relative grid size-10 place-items-center rounded-md text-ink-muted',
                    'transition-colors duration-150 ease-out-quint hover:bg-sunken hover:text-ink active:bg-line',
                    'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
                    pressed &&
                      'bg-primary-soft text-primary-text hover:bg-primary-soft hover:text-primary-text',
                  )}
                >
                  <Icon aria-hidden size={19} strokeWidth={1.6} />
                  {pressed ? (
                    <span
                      aria-hidden
                      className="absolute -left-2 top-2 bottom-2 w-0.5 rounded-full bg-accent"
                    />
                  ) : null}
                </button>
              </Tooltip>
            </li>
          );
        })}
      </ul>
      {footer ? (
        <div className="mt-auto flex flex-col items-center gap-1 pt-2">{footer}</div>
      ) : null}
    </nav>
  );
}
