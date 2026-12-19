import { describe, expect, it } from 'vitest';
import { describeSavedAt } from './SaveStatus.jsx';

const NOW = Date.parse('2026-12-19T12:00:00Z');

describe('describeSavedAt', () => {
  it('says "just now" inside a minute', () => {
    expect(describeSavedAt('2026-12-19T11:59:30Z', NOW)).toBe('Saved just now');
    expect(describeSavedAt(NOW + 5000, NOW)).toBe('Saved just now');
  });
  it('counts minutes inside an hour', () => {
    expect(describeSavedAt('2026-12-19T11:55:00Z', NOW)).toBe('Saved 5 min ago');
    expect(describeSavedAt('2026-12-19T11:00:01Z', NOW)).toBe('Saved 59 min ago');
  });
  it('shows a clock time after an hour', () => {
    expect(describeSavedAt('2026-12-19T09:00:00Z', NOW)).toMatch(/^Saved at /);
  });
  it('falls back to "Saved" for missing or bad times', () => {
    expect(describeSavedAt(null, NOW)).toBe('Saved');
    expect(describeSavedAt('not a date', NOW)).toBe('Saved');
  });
});
