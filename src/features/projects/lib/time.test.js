import { describe, expect, it } from 'vitest';
import { formatDate, formatRelativeTime } from './time.js';

const now = Date.parse('2026-12-19T12:00:00.000Z');

describe('formatRelativeTime', () => {
  it('formats recent and older edits', () => {
    expect(formatRelativeTime('2026-12-19T11:59:40.000Z', now)).toBe('just now');
    expect(formatRelativeTime('2026-12-19T11:55:00.000Z', now)).toBe('5 minutes ago');
    expect(formatRelativeTime('2026-12-18T12:00:00.000Z', now)).toBe('yesterday');
    expect(formatRelativeTime('2026-11-28T12:00:00.000Z', now)).toBe('3 weeks ago');
  });
  it('returns an empty string for invalid input', () => {
    expect(formatRelativeTime('soon', now)).toBe('');
    expect(formatRelativeTime(undefined, now)).toBe('');
  });
});

describe('formatDate', () => {
  it('formats a readable date', () => {
    expect(formatDate('2026-12-19T12:00:00.000Z')).toBe('19 Dec 2026');
    expect(formatDate('')).toBe('');
  });
});
