import { describe, expect, it } from 'vitest';
import { findTypeaheadMatch } from './typeahead.js';

const labels = ['Ajrakh', 'Kalamkari', 'Kangura border', 'Floral', 'Paisley', 'Kalash'];

describe('findTypeaheadMatch', () => {
  it('finds the first label starting with the query', () => {
    expect(findTypeaheadMatch(labels, 'f', -1)).toBe(3);
    expect(findTypeaheadMatch(labels, 'kan', -1)).toBe(2);
    expect(findTypeaheadMatch(labels, 'KALA', -1)).toBe(1);
  });

  it('cycles through items when one letter repeats', () => {
    expect(findTypeaheadMatch(labels, 'k', 1)).toBe(2);
    expect(findTypeaheadMatch(labels, 'kk', 2)).toBe(5);
    expect(findTypeaheadMatch(labels, 'kkk', 5)).toBe(1);
  });

  it('keeps the current item when a longer query still matches it', () => {
    expect(findTypeaheadMatch(labels, 'kala', 1)).toBe(1);
    expect(findTypeaheadMatch(labels, 'kalas', 1)).toBe(5);
  });

  it('skips disabled items and reports no match', () => {
    expect(findTypeaheadMatch(labels, 'k', -1, (index) => index === 1)).toBe(2);
    expect(findTypeaheadMatch(labels, 'z', 0)).toBe(-1);
    expect(findTypeaheadMatch([], 'a', -1)).toBe(-1);
  });
});
