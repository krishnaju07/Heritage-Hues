import { describe, expect, it } from 'vitest';
import { splitList } from './PresentLookText.jsx';

describe('splitList', () => {
  it('splits the lookbook separators', () => {
    expect(splitList('Hand-block printed Ajrakh silk · Tailored cotton-linen')).toEqual([
      'Hand-block printed Ajrakh silk',
      'Tailored cotton-linen',
    ]);
    expect(splitList('Wrap bodice, flowing cape sleeves; wide-leg trousers')).toEqual([
      'Wrap bodice',
      'flowing cape sleeves',
      'wide-leg trousers',
    ]);
    expect(splitList('One\nTwo')).toEqual(['One', 'Two']);
  });
  it('drops empty parts and tolerates non-strings', () => {
    expect(splitList(' · ,, ')).toEqual([]);
    expect(splitList(null)).toEqual([]);
    expect(splitList(undefined)).toEqual([]);
  });
});
