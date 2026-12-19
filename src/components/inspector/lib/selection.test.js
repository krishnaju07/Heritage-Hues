import { describe, expect, it } from 'vitest';
import { countMovableUnits, groupState, sharedValue } from './selection.js';

const m = (id, extra = {}) => ({ id, groupId: null, locked: false, ...extra });

describe('countMovableUnits', () => {
  it('counts a group once and skips locked instances', () => {
    expect(countMovableUnits([m('a'), m('b', { groupId: 'g' }), m('c', { groupId: 'g' }), m('d', { locked: true })])).toBe(2);
  });

  it('is zero for nothing', () => {
    expect(countMovableUnits([])).toBe(0);
  });
});

describe('groupState', () => {
  it('allows grouping two loose motifs', () => {
    expect(groupState([m('a'), m('b')])).toEqual({ canGroup: true, canUngroup: false });
  });

  it('offers only ungroup for one complete group', () => {
    expect(groupState([m('a', { groupId: 'g' }), m('b', { groupId: 'g' })])).toEqual({ canGroup: false, canUngroup: true });
  });

  it('allows merging a group with a loose motif', () => {
    expect(groupState([m('a', { groupId: 'g' }), m('b')])).toEqual({ canGroup: true, canUngroup: true });
  });

  it('cannot group a single motif', () => {
    expect(groupState([m('a')]).canGroup).toBe(false);
  });
});

describe('sharedValue', () => {
  it('returns the common value or null', () => {
    expect(sharedValue([{ v: 1 }, { v: 1 }], (x) => x.v)).toBe(1);
    expect(sharedValue([{ v: 1 }, { v: 2 }], (x) => x.v)).toBeNull();
    expect(sharedValue([], (x) => x.v)).toBeNull();
  });
});
