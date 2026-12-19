import { describe, expect, it } from 'vitest';
import {
  filterProjects,
  framesFirst,
  garmentsInUse,
  recentProjects,
  sortProjects,
} from './projectList.js';

const projects = [
  {
    id: 'prj_aaaaaa',
    name: 'Indigo kurta',
    garmentId: 'kurta',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'prj_bbbbbb',
    name: 'Café saree',
    garmentId: 'saree',
    updatedAt: '2026-12-18T10:00:00.000Z',
  },
  {
    id: 'prj_cccccc',
    name: 'antique blouse',
    garmentId: 'blouse',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  { id: 'prj_dddddd', name: 'Look 2', garmentId: 'kurta', updatedAt: 'not a date' },
  { id: 'prj_eeeeee', name: 'Look 10', garmentId: 'kurta', updatedAt: '2026-12-10T10:00:00.000Z' },
];
const garmentName = (id) => ({ kurta: 'Kurta', saree: 'Saree', blouse: 'Blouse' })[id] ?? '';

describe('filterProjects', () => {
  it('keeps everything with no filters', () => {
    expect(filterProjects(projects)).toHaveLength(5);
  });
  it('matches names case- and accent-insensitively', () => {
    expect(filterProjects(projects, { query: 'cafe' }).map((p) => p.id)).toEqual(['prj_bbbbbb']);
    expect(filterProjects(projects, { query: '  INDIGO ' }).map((p) => p.id)).toEqual([
      'prj_aaaaaa',
    ]);
  });
  it('matches the garment name when a resolver is given', () => {
    expect(filterProjects(projects, { query: 'kurta', garmentName })).toHaveLength(3);
    expect(filterProjects(projects, { query: 'blouse' })).toHaveLength(1);
  });
  it('filters by garment and combines with the query', () => {
    expect(filterProjects(projects, { garmentId: 'kurta' })).toHaveLength(3);
    expect(filterProjects(projects, { garmentId: 'kurta', query: 'look' })).toHaveLength(2);
  });
  it('tolerates a missing list', () => {
    expect(filterProjects(undefined)).toEqual([]);
  });
});

describe('sortProjects', () => {
  it('sorts by most recent first, invalid dates last, ties by name', () => {
    expect(sortProjects(projects, 'recent').map((p) => p.id)).toEqual([
      'prj_bbbbbb',
      'prj_cccccc',
      'prj_eeeeee',
      'prj_aaaaaa',
      'prj_dddddd',
    ]);
  });
  it('sorts by name naturally (Look 2 before Look 10) and ignores case', () => {
    expect(sortProjects(projects, 'name').map((p) => p.name)).toEqual([
      'antique blouse',
      'Café saree',
      'Indigo kurta',
      'Look 2',
      'Look 10',
    ]);
  });
  it('falls back to recent for unknown sorts and never mutates the input', () => {
    const copy = [...projects];
    expect(sortProjects(projects, 'bogus')[0].id).toBe('prj_bbbbbb');
    expect(projects).toEqual(copy);
  });
});

describe('recentProjects and garmentsInUse', () => {
  it('returns the latest n', () => {
    expect(recentProjects(projects, 2).map((p) => p.id)).toEqual(['prj_bbbbbb', 'prj_cccccc']);
    expect(recentProjects(projects, -1)).toEqual([]);
  });
  it('lists used garments in catalogue order', () => {
    expect(garmentsInUse(projects, ['saree', 'kurta', 'lehenga', 'blouse'])).toEqual([
      'saree',
      'kurta',
      'blouse',
    ]);
  });
});

describe('framesFirst', () => {
  it('puts keepsake frames first and keeps each group in order', () => {
    const list = [
      { id: 'a', garmentId: 'kurta' },
      { id: 'b', garmentId: 'frame-bookmark' },
      { id: 'c', garmentId: 'saree' },
      { id: 'd', garmentId: 'frame-postcard' },
    ];
    const isFrameId = (id) => id.startsWith('frame-');
    expect(framesFirst(list, isFrameId).map((p) => p.id)).toEqual(['b', 'd', 'a', 'c']);
    expect(framesFirst(null, isFrameId)).toEqual([]);
  });
});
