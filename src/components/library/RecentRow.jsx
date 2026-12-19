import { LibraryEntryTile } from './LibraryEntryTile.jsx';

/**
 * "Recently used": the last motifs, prints, borders and fabrics the person
 * used, newest first, in a horizontally scrolling row.
 *
 * @param {object} props
 * @param {import('./librarySearch.js').LibraryEntry[]} props.entries
 * @param {object} props.context   see LibraryEntryTile
 * @param {() => void} props.onClear
 */
export function RecentRow({ entries, context, onClear }) {
  if (entries.length === 0) return null;
  return (
    <section aria-labelledby="library-recent" className="pb-3">
      <div className="flex items-center justify-between px-4 pb-1.5">
        <h3 id="library-recent" className="type-eyebrow text-ink-subtle">
          Recently used
        </h3>
        <button
          type="button"
          onClick={onClear}
          className="rounded-xs px-1.5 py-0.5 text-micro font-medium text-ink-subtle transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus pointer-coarse:min-h-11"
        >
          Clear
        </button>
      </div>
      <ul
        className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-1"
        aria-label="Recently used"
      >
        {entries.map((entry) => (
          <li
            key={entry.key}
            className={entry.type === 'border' ? 'w-40 shrink-0' : 'w-18 shrink-0'}
          >
            <LibraryEntryTile entry={entry} context={context} />
          </li>
        ))}
      </ul>
    </section>
  );
}
