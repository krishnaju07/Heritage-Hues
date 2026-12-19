import { describe, expect, it } from 'vitest';
import { parsePath } from './parse.js';
import { normalizePath } from './normalize.js';

const types = (d) => parsePath(d).map((c) => c.type).join('');
const values = (d) => parsePath(d).map((c) => c.values);

describe('parsePath', () => {
  it('parses every absolute command', () => {
    const d = 'M10 20 L30 40 H50 V60 C1 2 3 4 5 6 S7 8 9 10 Q11 12 13 14 T15 16 A5 6 30 1 0 17 18 Z';
    expect(types(d)).toBe('MLHVCSQTAZ');
    expect(values(d)).toEqual([
      [10, 20],
      [30, 40],
      [50],
      [60],
      [1, 2, 3, 4, 5, 6],
      [7, 8, 9, 10],
      [11, 12, 13, 14],
      [15, 16],
      [5, 6, 30, 1, 0, 17, 18],
      [],
    ]);
  });

  it('converts every relative command to absolute coordinates', () => {
    const d = 'm10 10 l5 5 h5 v5 c1 1 2 2 3 3 s1 1 2 2 q1 1 2 2 t2 2 a5 5 0 0 1 10 0 z';
    expect(values(d)).toEqual([
      [10, 10],
      [15, 15],
      [20],
      [20],
      [21, 21, 22, 22, 23, 23],
      [24, 24, 25, 25],
      [26, 26, 27, 27],
      [29, 29],
      [5, 5, 0, 0, 1, 39, 29],
      [],
    ]);
  });

  it('resets the current point to the subpath start after Z', () => {
    expect(values('M10 10 L20 10 Z l5 5')).toEqual([[10, 10], [20, 10], [], [15, 15]]);
  });

  it('expands implicit repeats, including linetos after a moveto', () => {
    expect(types('M0 0 10 0 10 10')).toBe('MLL');
    expect(values('m0 0 10 0 0 10')).toEqual([[0, 0], [10, 0], [10, 10]]);
    expect(types('L0 0')).toBe('');
    expect(types('M0 0 C1 1 2 2 3 3 4 4 5 5 6 6')).toBe('MCC');
    expect(types('M0 0 h1 2 3')).toBe('MHHH');
    expect(values('M0 0 h1 2 3')).toEqual([[0, 0], [1], [3], [6]]);
  });

  it('reads compact number syntax', () => {
    expect(values('M1.5.5-1-2e1L.5-.5')).toEqual([
      [1.5, 0.5],
      [-1, -20],
      [0.5, -0.5],
    ]);
    expect(values('M1e-1,2E+1')).toEqual([[0.1, 20]]);
  });

  it('reads arc flags written without separators', () => {
    expect(values('M0 0a5 5 0 1110 10')).toEqual([[0, 0], [5, 5, 0, 1, 1, 10, 10]]);
    expect(values('M0 0A5,5,0,0,1,10,0')[1]).toEqual([5, 5, 0, 0, 1, 10, 0]);
  });

  it('uses absolute arc radii', () => {
    expect(values('M0 0 A-5 -6 0 0 1 10 0')[1].slice(0, 2)).toEqual([5, 6]);
  });

  it('stops at the first error and keeps what came before (SVG error handling)', () => {
    expect(types('M0 0 L10 10 L20')).toBe('ML');
    expect(types('M0 0 L10 10 X 5 5')).toBe('ML');
    expect(types('M0 0 A5 5 0 2 0 10 10')).toBe('M');
    expect(parsePath('')).toEqual([]);
    expect(parsePath(null)).toEqual([]);
    expect(parsePath('L0 0 L5 5')).toEqual([]);
  });

  it('treats an initial relative moveto as absolute', () => {
    expect(values('m5 6')).toEqual([[5, 6]]);
  });
});

describe('normalizePath', () => {
  it('reduces H, V, S, Q, T and A to L and C segments', () => {
    const [sub] = normalizePath('M0 0 H10 V10 S20 20 30 10 Q40 0 50 10 T70 10 A10 10 0 0 1 90 10');
    expect(sub.segments.map((s) => s.type).join('')).toBe('LLCCCCC');
  });

  it('reflects the previous control point for S and T', () => {
    const [sub] = normalizePath('M0 0 C0 10 10 10 10 0 S20 -10 20 0');
    expect(sub.segments[1].c1).toEqual([10, -10]);
    const [quad] = normalizePath('M0 0 Q5 10 10 0 T20 0');
    // T's implied control point is (15, -10); degree elevation puts c1 at from + 2/3 (q − from).
    expect(quad.segments[1].c1[0]).toBeCloseTo(10 + (2 / 3) * 5);
    expect(quad.segments[1].c1[1]).toBeCloseTo((2 / 3) * -10);
  });

  it('uses the current point as control when S or T follow other commands', () => {
    const [sub] = normalizePath('M0 0 L10 0 S20 10 30 0');
    expect(sub.segments[1].c1).toEqual([10, 0]);
  });

  it('closes subpaths and drops lone movetos', () => {
    const subs = normalizePath('M0 0 M5 5 L10 5 L10 10 Z');
    expect(subs).toHaveLength(1);
    expect(subs[0].closed).toBe(true);
    expect(subs[0].segments.at(-1)).toMatchObject({ type: 'L', to: [5, 5] });
  });

  it('turns zero-radius arcs into lines and omits zero-length arcs', () => {
    expect(normalizePath('M0 0 A0 5 0 0 1 10 0')[0].segments[0].type).toBe('L');
    expect(normalizePath('M0 0 A5 5 0 0 1 0 0 L1 1')[0].segments).toHaveLength(1);
  });
});
