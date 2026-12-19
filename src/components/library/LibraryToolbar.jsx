import { SearchField, SegmentedControl } from '@/components/common';
import { cn } from '@/utils';
import { SEARCH_KINDS } from './librarySearch.js';
import { LIBRARY_TABS } from './libraryTabs.js';

const CHIP =
  'inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-label transition-colors duration-150 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus pointer-coarse:h-11';

function Chip({ pressed, onClick, children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        CHIP,
        pressed
          ? 'border-primary bg-primary-soft text-primary-text'
          : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink',
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * Top of the library: search across everything, category chips while
 * searching, the recolour preview for motifs, and (where there is no rail,
 * e.g. the phone sheet) a scrolling strip of sections.
 *
 * @param {object} props
 * @param {string} props.query
 * @param {boolean} props.searching   the query has words to match
 * @param {(query: string) => void} props.onQueryChange
 * @param {string} props.kind
 * @param {(kind: string) => void} props.onKindChange
 * @param {Record<string, number>} props.counts
 * @param {boolean} props.showColorMode
 * @param {'original'|'palette'} props.colorMode
 * @param {(mode: 'original'|'palette') => void} props.onColorModeChange
 * @param {boolean} props.canPreviewPalette
 * @param {boolean} props.showTabs
 * @param {string} props.tabId
 * @param {(tabId: string) => void} props.onTabChange
 */
export function LibraryToolbar({
  query,
  searching,
  onQueryChange,
  kind,
  onKindChange,
  counts,
  showColorMode,
  colorMode,
  onColorModeChange,
  canPreviewPalette,
  showTabs,
  tabId,
  onTabChange,
}) {
  return (
    <div className="sticky top-0 z-10 space-y-2.5 border-b border-line bg-surface px-3 pb-3 pt-3">
      <SearchField
        value={query}
        onChange={onQueryChange}
        onClear={() => onQueryChange('')}
        label="Search the library"
        placeholder="Search motifs, prints, fabrics…"
      />

      {searching ? (
        <div
          className="scrollbar-none -mx-3 flex gap-1.5 overflow-x-auto px-3"
          role="group"
          aria-label="Filter results"
        >
          {SEARCH_KINDS.filter((k) => k.id === 'all' || counts[k.id] > 0 || kind === k.id).map(
            (k) => (
              <Chip key={k.id} pressed={kind === k.id} onClick={() => onKindChange(k.id)}>
                {k.label}
                <span className="tabular text-micro opacity-75">{counts[k.id] ?? 0}</span>
              </Chip>
            ),
          )}
        </div>
      ) : null}

      {showTabs && !searching ? (
        <div
          className="scrollbar-none -mx-3 flex gap-1.5 overflow-x-auto px-3"
          role="group"
          aria-label="Library sections"
        >
          {LIBRARY_TABS.map((t) => (
            <Chip key={t.id} pressed={tabId === t.id} onClick={() => onTabChange(t.id)}>
              <t.icon aria-hidden size={14} strokeWidth={1.75} />
              {t.label}
            </Chip>
          ))}
        </div>
      ) : null}

      {showColorMode ? (
        <SegmentedControl
          label="Motif colours"
          size="sm"
          fullWidth
          value={colorMode}
          onChange={onColorModeChange}
          options={[
            { value: 'original', label: 'Original colours' },
            { value: 'palette', label: 'Your palette', disabled: !canPreviewPalette },
          ]}
        />
      ) : null}
    </div>
  );
}
