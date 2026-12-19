import { describe, expect, it } from 'vitest';
import { cn } from '@/utils';
import { cx } from './cx.js';

describe('cx', () => {
  it('is the app-wide cn, so the kit and the app share one merge config', () => {
    expect(cx).toBe(cn);
  });

  it('keeps token sizes next to token colours, as kit components rely on', () => {
    expect(cx('text-label font-medium', 'text-ink-muted')).toBe('text-label font-medium text-ink-muted');
    expect(cx('rounded-md shadow-pop', 'rounded-lg')).toBe('shadow-pop rounded-lg');
  });
});
