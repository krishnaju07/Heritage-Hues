import { describe, expect, it } from 'vitest';
import { cn } from './cn.js';

describe('cn', () => {
  it('keeps a token font size next to a token colour', () => {
    expect(cn('text-label text-ink')).toBe('text-label text-ink');
  });
  it('lets a later token of the same kind win', () => {
    expect(cn('text-label', 'text-body')).toBe('text-body');
    expect(cn('shadow-panel', 'shadow-pop')).toBe('shadow-pop');
    expect(cn('rounded-sm', 'rounded-lg')).toBe('rounded-lg');
  });
});
