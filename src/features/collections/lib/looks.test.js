import { describe, expect, it } from 'vitest';
import {
  ALL_SEASONS,
  collectionLooks,
  filterBySeason,
  moveItem,
  projectSeason,
  sampleSeason,
  seasonChips,
  seasonLabel,
  sortLooks,
  toDisplayList,
} from './looks.js';

const samples = [
  { number: '01', season: 'spring-summer' },
  { number: '02', season: 'festive' },
  { number: '03', season: 'spring-summer' },
  { number: '04', season: 'unknown' },
];
const metas = [
  { id: 'prj_aaaaaa', name: 'B', updatedAt: '2026-12-01T00:00:00Z', look: { season: 'resort' } },
  { id: 'prj_bbbbbb', name: 'A', updatedAt: '2026-12-05T00:00:00Z', look: { season: null } },
  { id: 'prj_cccccc', name: 'C', updatedAt: '2026-12-03T00:00:00Z', look: { season: 'resort' } },
];

describe('seasons', () => {
  it('labels known seasons only', () => {
    expect(seasonLabel('autumn-winter')).toBe('Autumn / Winter');
    expect(seasonLabel(null)).toBe('');
  });
  it('builds chips for seasons that occur, in catalogue order, with counts', () => {
    expect(seasonChips(samples, sampleSeason)).toEqual([
      { id: ALL_SEASONS, label: 'All seasons', count: 4 },
      { id: 'spring-summer', label: 'Spring / Summer', count: 2 },
      { id: 'festive', label: 'Festive / Occasionwear', count: 1 },
    ]);
    expect(seasonChips(metas, projectSeason).map((c) => c.id)).toEqual([ALL_SEASONS, 'resort']);
  });
  it('filters by season, keeping all for ALL_SEASONS', () => {
    expect(filterBySeason(samples, 'spring-summer', sampleSeason).map((l) => l.number)).toEqual([
      '01',
      '03',
    ]);
    expect(filterBySeason(samples, ALL_SEASONS, sampleSeason)).toHaveLength(4);
    expect(filterBySeason(metas, 'resort', projectSeason)).toHaveLength(2);
  });
});

describe('collectionLooks and sortLooks', () => {
  it('resolves ids in collection order and skips missing projects', () => {
    const collection = { projectIds: ['prj_cccccc', 'prj_gone00', 'prj_aaaaaa'] };
    expect(collectionLooks(collection, metas).map((p) => p.id)).toEqual([
      'prj_cccccc',
      'prj_aaaaaa',
    ]);
    expect(collectionLooks(null, metas)).toEqual([]);
  });
  it('keeps order for "order" and sorts otherwise', () => {
    expect(sortLooks(metas, 'order').map((p) => p.id)).toEqual([
      'prj_aaaaaa',
      'prj_bbbbbb',
      'prj_cccccc',
    ]);
    expect(sortLooks(metas, 'name').map((p) => p.name)).toEqual(['A', 'B', 'C']);
    expect(sortLooks(metas, 'recent').map((p) => p.id)).toEqual([
      'prj_bbbbbb',
      'prj_cccccc',
      'prj_aaaaaa',
    ]);
  });
});

describe('moveItem', () => {
  it('moves an item without mutating the input', () => {
    const list = ['a', 'b', 'c', 'd'];
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(list, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(list).toEqual(['a', 'b', 'c', 'd']);
  });
  it('clamps the target and ignores a bad source index', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 99)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b'], 5, 0)).toEqual(['a', 'b']);
  });
});

describe('toDisplayList', () => {
  it('splits strings on middots, new lines and semicolons', () => {
    expect(toDisplayList('Silk · Cotton-linen')).toEqual(['Silk', 'Cotton-linen']);
    expect(toDisplayList('Wrap bodice\nCape sleeves; Trousers')).toEqual([
      'Wrap bodice',
      'Cape sleeves',
      'Trousers',
    ]);
  });
  it('passes arrays through and handles empties', () => {
    expect(toDisplayList([' Silk ', ''])).toEqual(['Silk']);
    expect(toDisplayList(null)).toEqual([]);
  });
});
