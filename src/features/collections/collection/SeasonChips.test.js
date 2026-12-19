import { describe, expect, it } from 'vitest';
import { hasUsefulSeasonFilter } from './SeasonChips.jsx';

describe('hasUsefulSeasonFilter', () => {
  it('hides the filter when no season is in use', () => {
    expect(hasUsefulSeasonFilter([{ id: 'all', count: 3 }])).toBe(false);
  });
  it('hides it when one season already covers every look', () => {
    expect(
      hasUsefulSeasonFilter([
        { id: 'all', count: 3 },
        { id: 'resort', count: 3 },
      ]),
    ).toBe(false);
  });
  it('shows it when one season narrows the list', () => {
    expect(
      hasUsefulSeasonFilter([
        { id: 'all', count: 3 },
        { id: 'resort', count: 1 },
      ]),
    ).toBe(true);
  });
  it('shows it for several seasons', () => {
    expect(
      hasUsefulSeasonFilter([
        { id: 'all', count: 3 },
        { id: 'resort', count: 2 },
        { id: 'festive', count: 1 },
      ]),
    ).toBe(true);
  });
});
