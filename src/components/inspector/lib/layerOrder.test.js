import { describe, expect, it } from 'vitest';
import { moveItem, reorderByDrop, toStack } from './layerOrder.js';

describe('moveItem', () => {
  it('moves an item to a new index', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  });

  it('returns the same array for no-ops and bad indices', () => {
    const list = ['a', 'b'];
    expect(moveItem(list, 1, 1)).toBe(list);
    expect(moveItem(list, 5, 0)).toBe(list);
  });

  it('clamps the target index', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 99)).toEqual(['b', 'c', 'a']);
  });
});

describe('stack helpers', () => {
  it('lists top first with document indices', () => {
    expect(toStack(['bottom', 'mid', 'top'])).toEqual([
      { item: 'top', docIndex: 2 },
      { item: 'mid', docIndex: 1 },
      { item: 'bottom', docIndex: 0 },
    ]);
  });
});

describe('reorderByDrop', () => {
  const doc = ['a', 'b', 'c', 'd']; // screen (top first): d c b a

  it('drops above a row on screen (higher in the stack)', () => {
    // drag a above c → screen d a c b → doc b c a d
    expect(reorderByDrop(doc, 'a', 'c', 'above')).toEqual(['b', 'c', 'a', 'd']);
  });

  it('drops below a row on screen (lower in the stack)', () => {
    // drag d below b → screen c b d a → doc a d b c
    expect(reorderByDrop(doc, 'd', 'b', 'below')).toEqual(['a', 'd', 'b', 'c']);
  });

  it('returns the same array when the order does not change', () => {
    expect(reorderByDrop(doc, 'c', 'd', 'below')).toBe(doc);
    expect(reorderByDrop(doc, 'c', 'c', 'above')).toBe(doc);
    expect(reorderByDrop(doc, 'x', 'c', 'above')).toBe(doc);
  });
});
