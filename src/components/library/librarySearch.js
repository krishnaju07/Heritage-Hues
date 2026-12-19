/*
 * Library search: one flat index over every library collection (motifs,
 * borders, prints, textures, garments, uploads, saved motifs), matched on
 * names, tags and categories. Pure, so it is unit-tested and memoised by the
 * panel.
 */

/** Chips shown while searching. 'upload' covers uploads and saved motifs. */
export const SEARCH_KINDS = Object.freeze([
  { id: 'all', label: 'All' },
  { id: 'motif', label: 'Motifs' },
  { id: 'print', label: 'Prints' },
  { id: 'border', label: 'Borders' },
  { id: 'texture', label: 'Textures' },
  { id: 'garment', label: 'Garments' },
  { id: 'upload', label: 'Yours' },
]);

const MAX_QUERY_LENGTH = 60;

/**
 * @typedef {object} LibraryEntry
 * @property {string} key        unique across kinds, e.g. 'motif:ajrakh-rosette'
 * @property {'motif'|'border'|'print'|'texture'|'garment'|'asset'|'saved'} type
 * @property {'motif'|'border'|'print'|'texture'|'garment'|'upload'} kind   chip the entry belongs to
 * @property {string} id
 * @property {string} name
 * @property {string} category   motif category, border family, print family, garment category …
 * @property {string} haystack   normalised searchable text (name first)
 * @property {string} nameKey    normalised name
 * @property {object} item       the original record
 */

/** Lower-case, strip accents and punctuation, collapse spaces, cap length. */
export function normalizeSearch(text) {
  return String(text ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]+/g, ' ')
    .replace(/[-\s]+/g, ' ')
    .trim()
    .slice(0, MAX_QUERY_LENGTH);
}

function entry(type, kind, item, { name = item.name, category = '', extra = [] } = {}) {
  const nameKey = normalizeSearch(name);
  const tags = Array.isArray(item.tags) ? item.tags : [];
  const haystack = normalizeSearch([name, category, ...tags, ...extra].join(' '));
  return {
    key: `${type}:${item.id}`,
    type,
    kind,
    id: item.id,
    name,
    category,
    haystack,
    nameKey,
    item,
  };
}

/**
 * Build the flat search index. Missing collections are treated as empty.
 * @param {object} sources
 * @returns {LibraryEntry[]}
 */
export function buildLibraryIndex({
  motifs = [],
  borders = [],
  prints = [],
  textures = [],
  garments = [],
  assets = [],
  savedMotifs = [],
} = {}) {
  return [
    ...motifs.map((m) =>
      entry('motif', 'motif', m, { category: m.category, extra: [m.origin ?? ''] }),
    ),
    ...prints.map((p) =>
      entry('print', 'print', p, {
        category: p.family ?? '',
        extra: [
          p.archiveNumber ? `archive ${p.archiveNumber} print archive` : '',
          p.description ?? '',
        ],
      }),
    ),
    ...borders.map((b) =>
      entry('border', 'border', b, {
        category: b.family ?? '',
        extra: ['border', b.description ?? ''],
      }),
    ),
    ...textures.map((t) =>
      entry('texture', 'texture', t, { category: 'fabric', extra: [t.description ?? ''] }),
    ),
    ...garments.map((g) =>
      entry('garment', 'garment', g, { category: g.category ?? '', extra: [g.description ?? ''] }),
    ),
    ...assets.map((a) =>
      entry('asset', 'upload', a, { category: 'upload', extra: ['upload', a.kind ?? ''] }),
    ),
    ...savedMotifs.map((s) => entry('saved', 'upload', s, { category: 'saved', extra: ['saved'] })),
  ];
}

/** Score one entry against query words; 0 = no match (every word must match). */
function scoreEntry(item, words) {
  let score = 0;
  for (const word of words) {
    if (item.nameKey === word) score += 100;
    else if (item.nameKey.startsWith(word)) score += 60;
    else if (` ${item.nameKey}`.includes(` ${word}`)) score += 40;
    else if (` ${item.haystack}`.includes(` ${word}`)) score += 20;
    else if (item.haystack.includes(word)) score += 8;
    else return 0;
  }
  return score;
}

/**
 * Entries matching every word of `query`, best first (ties keep index order).
 * An empty query returns every entry of the kind, in index order.
 * @param {LibraryEntry[]} index
 * @param {string} query
 * @param {{ kind?: string }} [options]
 * @returns {LibraryEntry[]}
 */
export function searchLibrary(index, query, { kind = 'all' } = {}) {
  const inKind = kind === 'all' ? index : index.filter((e) => e.kind === kind);
  const words = normalizeSearch(query).split(' ').filter(Boolean);
  if (words.length === 0) return inKind;
  return inKind
    .map((item, order) => ({ item, order, score: scoreEntry(item, words) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((r) => r.item);
}

/** Result counts per chip for the current query (chip badges). */
export function countByKind(results) {
  const counts = Object.fromEntries(SEARCH_KINDS.map((k) => [k.id, 0]));
  for (const r of results) counts[r.kind] = (counts[r.kind] ?? 0) + 1;
  counts.all = results.length;
  return counts;
}
