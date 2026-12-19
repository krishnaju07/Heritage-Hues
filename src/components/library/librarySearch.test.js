import { describe, expect, it } from 'vitest';
import { buildLibraryIndex, countByKind, normalizeSearch, searchLibrary } from './librarySearch.js';
import {
  RECENT_LIMIT,
  isRecentRef,
  pushRecent,
  resolveRecent,
  sanitizeRecent,
} from './recentItems.js';

const index = buildLibraryIndex({
  motifs: [
    {
      id: 'ajrakh-eight-point-star',
      name: 'Eight-point star',
      category: 'ajrakh',
      tags: ['star', 'geometric'],
    },
    { id: 'kalamkari-lotus', name: 'Lotus', category: 'kalamkari', tags: ['flower', 'pond'] },
    {
      id: 'kalamkari-lotus-pond',
      name: 'Lotus pond',
      category: 'kalamkari',
      tags: ['water', 'lotus'],
    },
    { id: 'paisley-buta', name: 'Buta', category: 'paisley', tags: ['paisley', 'mango'] },
  ],
  prints: [
    { id: 'archive-04', name: 'Magenta star rosette', family: 'archive', archiveNumber: '04' },
  ],
  borders: [
    {
      id: 'ajrakh-star-band',
      name: 'Star band',
      family: 'ajrakh',
      description: 'Eight-point stars',
    },
  ],
  textures: [{ id: 'silk', name: 'Silk', description: 'Fluid satin sheen' }],
  garments: [{ id: 'kurta', name: 'Kurta', category: 'Tops', description: 'Straight kurta' }],
  assets: [{ id: 'ast_abc123def', name: 'My block print', kind: 'raster' }],
  savedMotifs: [{ id: 'sav_abc123def', name: 'Lotus in indigo' }],
});

describe('normalizeSearch', () => {
  it('lower-cases, strips accents and punctuation, collapses spaces and hyphens', () => {
    expect(normalizeSearch('  Éight-Point   STAR! ')).toBe('eight point star');
    expect(normalizeSearch(null)).toBe('');
    expect(normalizeSearch('x'.repeat(200))).toHaveLength(60);
  });
});

describe('buildLibraryIndex', () => {
  it('creates unique keys and maps uploads and saved motifs to the "upload" chip', () => {
    const keys = index.map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(index.find((e) => e.id === 'ast_abc123def').kind).toBe('upload');
    expect(index.find((e) => e.id === 'sav_abc123def')).toMatchObject({
      type: 'saved',
      kind: 'upload',
    });
  });
  it('tolerates missing collections', () => {
    expect(buildLibraryIndex()).toEqual([]);
    expect(buildLibraryIndex({ motifs: [{ id: 'x', name: 'X' }] })).toHaveLength(1);
  });
});

describe('searchLibrary', () => {
  it('returns everything of the kind for an empty query, in index order', () => {
    expect(searchLibrary(index, '')).toHaveLength(index.length);
    expect(searchLibrary(index, '  ', { kind: 'motif' }).map((e) => e.id)).toEqual([
      'ajrakh-eight-point-star',
      'kalamkari-lotus',
      'kalamkari-lotus-pond',
      'paisley-buta',
    ]);
  });

  it('ranks an exact name above a prefix above a tag match', () => {
    const ids = searchLibrary(index, 'lotus').map((e) => e.id);
    expect(ids.slice(0, 3)).toEqual(['kalamkari-lotus', 'kalamkari-lotus-pond', 'sav_abc123def']);
  });

  it('requires every word to match somewhere', () => {
    // "Star band" starts with the word, so it outranks "Eight-point star".
    expect(searchLibrary(index, 'star ajrakh').map((e) => e.id)).toEqual([
      'ajrakh-star-band',
      'ajrakh-eight-point-star',
    ]);
    expect(searchLibrary(index, 'star pond')).toEqual([]);
  });

  it('matches tags, categories, descriptions and archive numbers', () => {
    expect(searchLibrary(index, 'mango').map((e) => e.id)).toEqual(['paisley-buta']);
    expect(searchLibrary(index, 'kalamkari', { kind: 'motif' })).toHaveLength(2);
    expect(searchLibrary(index, 'satin').map((e) => e.id)).toEqual(['silk']);
    expect(searchLibrary(index, 'archive 04').map((e) => e.id)).toEqual(['archive-04']);
  });

  it('filters by chip kind', () => {
    expect(searchLibrary(index, 'star', { kind: 'border' }).map((e) => e.id)).toEqual([
      'ajrakh-star-band',
    ]);
    expect(searchLibrary(index, '', { kind: 'upload' })).toHaveLength(2);
  });

  it('treats markup in the query as plain words', () => {
    expect(searchLibrary(index, '<img src=x onerror=alert(1)>')).toEqual([]);
  });
});

describe('countByKind', () => {
  it('counts results per chip', () => {
    const counts = countByKind(searchLibrary(index, 'star'));
    expect(counts).toMatchObject({ all: 3, motif: 1, border: 1, print: 1, texture: 0, upload: 0 });
  });
});

describe('recent items', () => {
  it('validates refs', () => {
    expect(isRecentRef({ type: 'motif', id: 'ajrakh-rosette' })).toBe(true);
    expect(isRecentRef({ type: 'garment', id: 'kurta' })).toBe(false);
    expect(isRecentRef({ type: 'motif', id: '../x' })).toBe(false);
    expect(isRecentRef(null)).toBe(false);
  });

  it('moves a used item to the front without duplicates and caps the list', () => {
    let list = [];
    for (let i = 0; i < RECENT_LIMIT + 3; i += 1)
      list = pushRecent(list, { type: 'motif', id: `m-${i}` });
    expect(list).toHaveLength(RECENT_LIMIT);
    expect(list[0].id).toBe(`m-${RECENT_LIMIT + 2}`);
    list = pushRecent(list, { type: 'motif', id: 'm-5' });
    expect(list[0].id).toBe('m-5');
    expect(list.filter((r) => r.id === 'm-5')).toHaveLength(1);
    expect(pushRecent(list, { type: 'motif', id: 'm-5' })).toBe(list);
    expect(pushRecent(list, { type: 'bad', id: 'x' })).toBe(list);
  });

  it('sanitises stored data and resolves against the index', () => {
    const stored = [
      { type: 'motif', id: 'kalamkari-lotus' },
      { type: 'motif', id: 'kalamkari-lotus' },
      'junk',
      { type: 'motif', id: 'gone' },
    ];
    const clean = sanitizeRecent(stored);
    expect(clean).toHaveLength(2);
    expect(sanitizeRecent('nope')).toEqual([]);
    const byKey = new Map(index.map((e) => [e.key, e]));
    expect(resolveRecent(clean, byKey).map((e) => e.id)).toEqual(['kalamkari-lotus']);
  });
});
