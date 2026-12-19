import { describe, expect, it } from 'vitest';
import { applyMatrix, IDENTITY, invert, multiply, toMatrix, toMatrixInit } from './matrix.js';
import { formatNumber, offsetPolyline, pointsToPathData } from './offset.js';
import { createLruCache } from './lru.js';

const close = (a, b) => a.forEach((p, i) => p.forEach((v, k) => expect(v).toBeCloseTo(b[i][k], 6)));

describe('offsetPolyline', () => {
  it('offsets to the left of travel for positive distances (y down)', () => {
    close(offsetPolyline([[0, 0], [100, 0]], 10), [[0, -10], [100, -10]]);
    close(offsetPolyline([[0, 0], [100, 0]], -10), [[0, 10], [100, 10]]);
  });

  it('mitres right-angle corners', () => {
    close(offsetPolyline([[0, 0], [100, 0], [100, 100]], -10), [[0, 10], [90, 10], [90, 100]]);
    close(offsetPolyline([[0, 0], [100, 0], [100, 100]], 10), [[0, -10], [110, -10], [110, 100]]);
  });

  it('bevels joins whose mitre would exceed the limit', () => {
    // A near hairpin: the mitre would be ~23× the distance.
    const out = offsetPolyline([[0, 0], [100, 0], [0, 10]], 10, { miterLimit: 4 });
    expect(out).toHaveLength(4);
    for (const p of out) expect(Math.hypot(p[0] - 100, p[1])).toBeLessThan(110);
  });

  it('handles closed polylines (every vertex is a join)', () => {
    const square = [[0, 0], [100, 0], [100, 100], [0, 100]];
    // Clockwise on screen: left of travel is outside.
    close(offsetPolyline(square, 10, { closed: true }), [[-10, -10], [110, -10], [110, 110], [-10, 110]]);
    close(offsetPolyline([...square, [0, 0]], -10, { closed: true }), [[10, 10], [90, 10], [90, 90], [10, 90]]);
  });

  it('ignores duplicate points and degenerate input', () => {
    close(offsetPolyline([[0, 0], [0, 0], [100, 0]], 5), [[0, -5], [100, -5]]);
    expect(offsetPolyline([[1, 2]], 5)).toEqual([[1, 2]]);
    expect(offsetPolyline(null, 5)).toEqual([]);
  });
});

describe('path data helpers', () => {
  it('formats compact numbers', () => {
    expect(formatNumber(1.23456)).toBe('1.235');
    expect(formatNumber(-0.0001)).toBe('0');
    expect(formatNumber(10)).toBe('10');
  });

  it('writes polylines as path data', () => {
    expect(pointsToPathData([[0, 0], [10, 5.5]], true)).toBe('M0 0L10 5.5Z');
    expect(pointsToPathData([])).toBe('');
  });
});

describe('matrix', () => {
  it('builds translate · rotate · scale', () => {
    const m = toMatrix({ x: 10, y: 20, rotation: 90, scaleX: 2, scaleY: 3 });
    close([applyMatrix(m, [1, 0])], [[10, 22]]);
    close([applyMatrix(m, [0, 1])], [[7, 20]]);
  });

  it('multiplies so that the right-hand matrix applies first', () => {
    const translate = toMatrix({ x: 10 });
    const scale = toMatrix({ scaleX: 2, scaleY: 2 });
    close([applyMatrix(multiply(translate, scale), [1, 1])], [[12, 2]]);
    close([applyMatrix(multiply(scale, translate), [1, 1])], [[22, 2]]);
  });

  it('inverts matrices and refuses singular ones', () => {
    const m = toMatrix({ x: 5, y: -3, rotation: 33, scaleX: 1.5, scaleY: 0.5 });
    const back = invert(m);
    close([applyMatrix(back, applyMatrix(m, [7, 11]))], [[7, 11]]);
    close([multiply(m, back)], [[...IDENTITY]]);
    expect(invert([0, 0, 0, 0, 1, 1])).toBeNull();
  });

  it('converts to a DOMMatrix2DInit dictionary', () => {
    expect(toMatrixInit([1, 2, 3, 4, 5, 6])).toEqual({ a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 });
  });
});

describe('createLruCache', () => {
  it('evicts the least recently used entry', () => {
    const evicted = [];
    const cache = createLruCache(2, { onEvict: (key) => evicted.push(key) });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.get('a');
    cache.set('c', 3);
    expect(evicted).toEqual(['b']);
    expect([...cache.keys()]).toEqual(['a', 'c']);
    expect(cache.peek('a')).toBe(1);
    expect(() => createLruCache(0)).toThrow(RangeError);
  });
});
