import { useState } from 'react';
import { SearchX } from 'lucide-react';
import { Button, EmptyState } from '@/components/common';
import { cn } from '@/utils';
import { LibraryEntryTile, entryColumns } from './LibraryEntryTile.jsx';

const GROUPS = [
  { type: 'motif', label: 'Motifs' },
  { type: 'print', label: 'Prints' },
  { type: 'border', label: 'Borders' },
  { type: 'texture', label: 'Fabrics' },
  { type: 'garment', label: 'Garments' },
  { type: 'asset', label: 'Your uploads' },
  { type: 'saved', label: 'Saved motifs' },
];

/** Results shown per group before "Show all" (keeps long result lists light). */
export const GROUP_PAGE = 9;

function ResultGroup({ label, entries, context, expanded, onExpand }) {
  const shown = expanded ? entries : entries.slice(0, GROUP_PAGE);
  const type = entries[0].type;
  return (
    <section aria-label={`${label}, ${entries.length} results`}>
      <h3 className="type-eyebrow flex items-baseline gap-1.5 px-4 pb-2 text-ink-subtle">
        {label} <span className="tabular font-normal">{entries.length}</span>
      </h3>
      <ul className={cn('grid gap-1.5 px-3', entryColumns(type))}>
        {shown.map((entry) => (
          <li key={entry.key}>
            <LibraryEntryTile entry={entry} context={context} />
          </li>
        ))}
      </ul>
      {entries.length > shown.length ? (
        <div className="px-4 pt-2">
          <Button variant="ghost" size="sm" onClick={onExpand}>
            Show all {entries.length} {label.toLowerCase()}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

/**
 * Search results across the whole library, grouped by kind, best matches
 * first inside each group.
 *
 * @param {object} props
 * @param {import('./librarySearch.js').LibraryEntry[]} props.results  already filtered by chip
 * @param {string} props.query
 * @param {object} props.context   see LibraryEntryTile
 * @param {() => void} props.onClear
 */
export function LibrarySearchResults({ results, query, context, onClear }) {
  const [expanded, setExpanded] = useState(() => new Set());

  if (results.length === 0) {
    return (
      <div className="px-4 py-8">
        <EmptyState
          size="sm"
          icon={SearchX}
          title="Nothing by that name"
          description={`No motif, print or fabric matches “${query}”. Try a craft word like lotus, star, jaal or paisley.`}
          action={
            <Button size="sm" variant="secondary" onClick={onClear}>
              Clear search
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-4">
      <p className="sr-only" role="status">
        {results.length} {results.length === 1 ? 'result' : 'results'}
      </p>
      {GROUPS.map(({ type, label }) => {
        const entries = results.filter((r) => r.type === type);
        if (entries.length === 0) return null;
        return (
          <ResultGroup
            key={type}
            label={label}
            entries={entries}
            context={context}
            expanded={expanded.has(type)}
            onExpand={() => setExpanded((set) => new Set(set).add(type))}
          />
        );
      })}
    </div>
  );
}
