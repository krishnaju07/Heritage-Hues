import { describe, expect, it } from 'vitest';
import { formatDocumentTitle } from './useDocumentTitle.js';

describe('formatDocumentTitle', () => {
  it('appends the brand suffix', () => {
    expect(formatDocumentTitle('Projects')).toBe('Projects — Heritage Hues by Nilaya Creative');
  });
  it('uses the suffix alone for empty titles', () => {
    expect(formatDocumentTitle('  ')).toBe('Heritage Hues by Nilaya Creative');
    expect(formatDocumentTitle(undefined)).toBe('Heritage Hues by Nilaya Creative');
  });
});
