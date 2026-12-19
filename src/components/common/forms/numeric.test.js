import { describe, expect, it } from 'vitest';
import { decimalsOf, formatNumber, normalizeValue, parseNumericInput } from './numeric.js';
import { moveActive, normalizeOptions, optionMatches } from './selectOptions.js';

describe('normalizeValue', () => {
  it('clamps and snaps to the step grid anchored at min', () => {
    expect(normalizeValue(73.4, { min: 12, max: 600, step: 1 })).toBe(73);
    expect(normalizeValue(5, { min: 12, max: 600, step: 1 })).toBe(12);
    expect(normalizeValue(0.456, { min: 0, max: 1, step: 0.01 })).toBe(0.46);
    expect(normalizeValue(0.1 + 0.2, { min: 0, max: 1, step: 0.1 })).toBe(0.3);
    expect(normalizeValue(13, { min: 0, max: 360, step: 15 })).toBe(15);
  });

  it('never overshoots max when the range is not a multiple of step', () => {
    expect(normalizeValue(100, { min: 0, max: 100, step: 15 })).toBe(90);
  });

  it('falls back for non-finite input and avoids negative zero', () => {
    expect(normalizeValue(Number.NaN, { min: 6, max: 240 })).toBe(6);
    expect(Object.is(normalizeValue(-0.001, { min: -1, max: 1, step: 0.01 }), 0)).toBe(true);
  });
});

describe('formatting', () => {
  it('derives decimals from the step', () => {
    expect(decimalsOf(1)).toBe(0);
    expect(decimalsOf(0.01)).toBe(2);
    expect(decimalsOf(0.5)).toBe(1);
    expect(decimalsOf(1e-7)).toBe(7);
    expect(formatNumber(72, 1)).toBe('72');
    expect(formatNumber(0.456, 0.01)).toBe('0.46');
    expect(formatNumber(-0.0001, 0.01)).toBe('0.00');
  });
});

describe('parseNumericInput', () => {
  it('parses numbers, units and comma decimals', () => {
    expect(parseNumericInput('72')).toBe(72);
    expect(parseNumericInput(' 45° ')).toBe(45);
    expect(parseNumericInput('12px')).toBe(12);
    expect(parseNumericInput('0,5')).toBe(0.5);
    expect(parseNumericInput('-.25')).toBe(-0.25);
  });

  it('evaluates simple arithmetic safely', () => {
    expect(parseNumericInput('72*2')).toBe(144);
    expect(parseNumericInput('180/3+5')).toBe(65);
    expect(parseNumericInput('(10+2)*3')).toBe(36);
    expect(parseNumericInput('-(4-10)')).toBe(6);
  });

  it('rejects anything else', () => {
    expect(parseNumericInput('')).toBeNaN();
    expect(parseNumericInput('alert(1)')).toBeNaN();
    expect(parseNumericInput('2**3')).toBeNaN();
    expect(parseNumericInput('1/0')).toBeNaN();
    expect(parseNumericInput('(1+2')).toBeNaN();
  });
});

describe('select options', () => {
  const options = [
    { value: 'grid', label: 'Grid' },
    { label: 'Offset', options: [{ value: 'half-drop', label: 'Half-drop' }, { value: 'brick', label: 'Brick', disabled: true }] },
    { value: 'radial', label: 'Radial', description: 'Rings around a centre' },
    { value: 3 },
  ];

  it('flattens groups and drops malformed entries', () => {
    const { groups, flat } = normalizeOptions(options);
    expect(flat.map((o) => o.value)).toEqual(['grid', 'half-drop', 'brick', 'radial']);
    expect(groups.map((g) => g.label)).toEqual([null, 'Offset', null]);
  });

  it('matches labels and descriptions', () => {
    expect(optionMatches({ label: 'Radial', description: 'Rings around a centre' }, 'ring')).toBe(true);
    expect(optionMatches({ label: 'Grid' }, '  ')).toBe(true);
    expect(optionMatches({ label: 'Grid' }, 'mirror')).toBe(false);
  });

  it('moves the active option among navigable indices', () => {
    const navigable = [0, 1, 3];
    expect(moveActive(navigable, 1, 'next')).toBe(3);
    expect(moveActive(navigable, 3, 'next')).toBe(3);
    expect(moveActive(navigable, 0, 'previous')).toBe(0);
    expect(moveActive(navigable, -1, 'previous')).toBe(3);
    expect(moveActive(navigable, -1, 'next')).toBe(0);
    expect(moveActive(navigable, 0, 'last')).toBe(3);
    expect(moveActive(navigable, 0, 'pageDown', 8)).toBe(3);
    expect(moveActive([], 0, 'next')).toBe(-1);
  });
});
