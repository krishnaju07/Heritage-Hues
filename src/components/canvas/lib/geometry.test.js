import { describe, expect, it } from 'vitest';
import { centerMotifsAt, expandToGroups, motifBounds, motifsInRect, rectFromPoints, rectsIntersect, unionBounds } from './geometry.js';

const m = (id, x, y, extra = {}) => ({ id, x, y, width: 100, height: 50, rotation: 0, visible: true, locked: false, groupId: null, ...extra });

describe('motifBounds', () => {
  it('is centred on the instance', () => {
    expect(motifBounds(m('a', 200, 100))).toEqual({ x: 150, y: 75, width: 100, height: 50 });
  });
  it('swaps sides at 90° and grows at 45°', () => {
    const b90 = motifBounds(m('a', 0, 0, { rotation: 90 }));
    expect(b90.width).toBeCloseTo(50, 9);
    expect(b90.height).toBeCloseTo(100, 9);
    const b45 = motifBounds(m('a', 0, 0, { width: 100, height: 100, rotation: 45 }));
    expect(b45.width).toBeCloseTo(Math.SQRT2 * 100, 9);
  });
  it('ignores negative sizes (flips)', () => {
    expect(motifBounds(m('a', 0, 0, { width: -100 })).width).toBe(100);
  });
});

describe('rects', () => {
  it('unions and intersects', () => {
    expect(unionBounds([{ x: 0, y: 0, width: 10, height: 10 }, { x: 20, y: 5, width: 5, height: 20 }])).toEqual({ x: 0, y: 0, width: 25, height: 25 });
    expect(unionBounds([])).toBeNull();
    expect(rectsIntersect({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 10, width: 5, height: 5 })).toBe(true);
    expect(rectsIntersect({ x: 0, y: 0, width: 10, height: 10 }, { x: 11, y: 0, width: 5, height: 5 })).toBe(false);
  });
  it('normalises a marquee dragged in any direction', () => {
    expect(rectFromPoints({ x: 50, y: 80 }, { x: 10, y: 20 })).toEqual({ x: 10, y: 20, width: 40, height: 60 });
  });
});

describe('motifsInRect (marquee hit test)', () => {
  const list = [m('a', 100, 100), m('b', 400, 100), m('c', 120, 130, { locked: true }), m('d', 110, 110, { visible: false })];
  it('returns visible, unlocked motifs touching the marquee', () => {
    expect(motifsInRect(list, { x: 0, y: 0, width: 160, height: 160 })).toEqual(['a']);
  });
  it('includes locked motifs on request', () => {
    expect(motifsInRect(list, { x: 0, y: 0, width: 160, height: 160 }, { includeLocked: true })).toEqual(['a', 'c']);
  });
  it('counts partial overlap', () => {
    expect(motifsInRect(list, { x: 345, y: 0, width: 10, height: 10 })).toEqual([]);
    expect(motifsInRect(list, { x: 345, y: 70, width: 10, height: 10 })).toEqual(['b']);
  });
});

describe('expandToGroups', () => {
  it('adds every member of touched groups in document order', () => {
    const list = [m('a', 0, 0, { groupId: 'g1' }), m('b', 0, 0), m('c', 0, 0, { groupId: 'g1' }), m('d', 0, 0, { groupId: 'g2' })];
    expect(expandToGroups(['c'], list)).toEqual(['a', 'c']);
    expect(expandToGroups(['b', 'd'], list)).toEqual(['b', 'd']);
  });
});

describe('centerMotifsAt (paste here)', () => {
  it('moves a set so its bounds centre lands on the point, keeping relative layout', () => {
    const moved = centerMotifsAt([m('a', 100, 100), m('b', 300, 100)], { x: 1000, y: 500 });
    expect(moved.map((x) => [x.x, x.y])).toEqual([[900, 500], [1100, 500]]);
  });
  it('returns the input for an empty list or no point', () => {
    const list = [m('a', 1, 1)];
    expect(centerMotifsAt(list, null)).toBe(list);
    expect(centerMotifsAt([], { x: 0, y: 0 })).toEqual([]);
  });
});
