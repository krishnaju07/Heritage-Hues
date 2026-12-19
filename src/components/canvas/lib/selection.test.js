import { describe, expect, it } from 'vitest';
import {
  describeSelection,
  sameSelection,
  selectedMotifIds,
  selectionFromMarquee,
  selectionOnMotifPress,
  selectionOnMotifRelease,
} from './selection.js';

const instances = [
  { id: 'a', groupId: 'g' },
  { id: 'b', groupId: 'g' },
  { id: 'c', groupId: null },
  { id: 'd', groupId: null, name: 'Lotus', locked: true },
];

describe('press and release', () => {
  it('selects the pressed motif with its group', () => {
    expect(selectionOnMotifPress({ selectedIds: ['c'], hitId: 'b', instances, additive: false })).toEqual({ ids: ['a', 'b'], release: null });
  });
  it('adds with shift/ctrl', () => {
    expect(selectionOnMotifPress({ selectedIds: ['c'], hitId: 'a', instances, additive: true }).ids).toEqual(['c', 'a', 'b']);
  });
  it('toggles off on release after an additive press on a selected motif', () => {
    const press = selectionOnMotifPress({ selectedIds: ['a', 'b', 'c'], hitId: 'c', instances, additive: true });
    expect(press).toEqual({ ids: ['a', 'b', 'c'], release: 'toggle' });
    expect(selectionOnMotifRelease({ selectedIds: press.ids, hitId: 'c', instances, release: press.release })).toEqual(['a', 'b']);
  });
  it('keeps a multi-selection while pressing (to drag it) and narrows on a plain click', () => {
    const press = selectionOnMotifPress({ selectedIds: ['a', 'b', 'c'], hitId: 'c', instances, additive: false });
    expect(press).toEqual({ ids: ['a', 'b', 'c'], release: 'single' });
    expect(selectionOnMotifRelease({ selectedIds: press.ids, hitId: 'c', instances, release: 'single' })).toEqual(['c']);
  });
  it('does not narrow when the selection is exactly the pressed group', () => {
    expect(selectionOnMotifPress({ selectedIds: ['a', 'b'], hitId: 'a', instances, additive: false }).release).toBeNull();
  });
});

describe('marquee', () => {
  it('replaces or adds, expanding groups', () => {
    expect(selectionFromMarquee({ selectedIds: ['c'], hitIds: ['a'], instances, additive: false })).toEqual(['a', 'b']);
    expect(selectionFromMarquee({ selectedIds: ['c'], hitIds: ['a'], instances, additive: true })).toEqual(['c', 'a', 'b']);
  });
});

describe('selection identity', () => {
  it('compares selections', () => {
    expect(sameSelection({ type: 'motifs', ids: ['a'] }, { type: 'motifs', ids: ['a'] })).toBe(true);
    expect(sameSelection({ type: 'region', id: 'x' }, { type: 'region', id: 'y' })).toBe(false);
    expect(sameSelection({ type: 'none' }, { type: 'none' })).toBe(true);
    expect(selectedMotifIds({ type: 'region', id: 'x' })).toEqual([]);
  });
});

describe('describeSelection', () => {
  const garment = { name: 'Kurta', regions: [{ id: 'front-body', label: 'Front body' }], borders: [{ id: 'hem', label: 'Hem' }] };
  it('describes each selection type', () => {
    expect(describeSelection({ type: 'region', id: 'front-body' }, { garment, viewLabel: 'front' })).toMatch(/^Front body selected, front view/);
    expect(describeSelection({ type: 'border', id: 'hem' }, { garment })).toMatch(/^Hem border selected/);
    expect(describeSelection({ type: 'motifs', ids: ['d'] }, { motifs: instances })).toMatch(/^Lotus \(locked\) selected/);
    expect(describeSelection({ type: 'motifs', ids: ['a', 'b'] }, { motifs: instances })).toMatch(/^2 motifs selected/);
    expect(describeSelection({ type: 'none' })).toMatch(/^Nothing selected/);
  });
});
