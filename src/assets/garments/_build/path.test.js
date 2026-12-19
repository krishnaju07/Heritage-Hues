import { describe, expect, it } from 'vitest';
import {
  AXIS_X,
  builtPathBounds,
  closedPath,
  edge,
  flattenBuiltPath,
  mirror,
  mirrorPath,
  offsetEdge,
  openPath,
  part,
  reverse,
  symmetric,
  symmetricRing,
  translatePath,
  withTangents,
} from './path.js';

const signedArea = (points) =>
  points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0);

describe('edge()', () => {
  it('reads anchors with optional tangents', () => {
    expect(edge('600 176 @180, 570 171, 538.5 122')).toEqual([
      [600, 176, 180],
      [570, 171],
      [538.5, 122],
    ]);
  });

  it('rejects malformed anchor text', () => {
    expect(() => edge('600 176')).toThrow(/at least two/);
    expect(() => edge('600 x, 1 2')).toThrow(/cannot read/);
  });
});

describe('splines', () => {
  it('two anchors without tangents are a straight line', () => {
    expect(openPath(edge('0 0, 10 0'))).toBe('M 0 0 L 10 0');
  });

  it('a part of an edge reproduces exactly the same curve', () => {
    const e = edge('100 100, 160 140, 200 230, 230 380');
    const whole = openPath(e);
    const halves = openPath(part(e, 0, 2), part(e, 2, 3));
    expect(halves).toBe(whole);
    expect(openPath(part(e, 3, 1))).toBe(openPath(reverse(part(e, 1, 3))));
  });

  it('withTangents makes every anchor explicit without moving it', () => {
    const t = withTangents(edge('0 0, 10 10, 20 0'));
    expect(t.map((p) => [p[0], p[1]])).toEqual([
      [0, 0],
      [10, 10],
      [20, 0],
    ]);
    expect(t[1][2]).toBeCloseTo(0);
  });

  it('refuses edges that do not meet', () => {
    expect(() => openPath(edge('0 0, 10 0'), edge('20 0, 30 0'))).toThrow(/do not meet/);
  });
});

describe('symmetry', () => {
  it('mirror reflects about the axis and reverses travel', () => {
    expect(mirror(edge('500 100, 540 200'))).toEqual([
      [2 * AXIS_X - 540, 200],
      [2 * AXIS_X - 500, 100],
    ]);
    expect(mirror(edge('500 100 @30, 540 200'))[1][2]).toBe(-30);
  });

  it('symmetric() joins a half with its mirror smoothly on the axis', () => {
    const full = symmetric(edge('400 100, 500 130, 600 140 @0'));
    expect(full).toHaveLength(5);
    expect(full[4][0]).toBe(800);
    expect(() => symmetric(edge('400 100, 500 130'))).toThrow(/axis/);
  });

  it('symmetric rings are mirror images of themselves', () => {
    const ring = symmetricRing([
      edge('600 100 @180, 500 120, 450 200'),
      edge('450 200, 470 400'),
      edge('470 400, 600 420 @0'),
    ]);
    const b = builtPathBounds(ring);
    expect(b.x + b.width / 2).toBeCloseTo(AXIS_X, 5);
    expect(builtPathBounds(mirrorPath(ring))).toEqual(b);
  });
});

describe('closed paths', () => {
  it('are normalised to clockwise winding', () => {
    const square = (order) => closedPath(...order.map((pair) => edge(pair)));
    const cw = square(['0 0, 10 0', '10 0, 10 10', '10 10, 0 10']);
    const ccw = square(['0 0, 0 10', '0 10, 10 10', '10 10, 10 0']);
    for (const d of [cw, ccw]) {
      const [{ points, closed }] = flattenBuiltPath(d);
      expect(closed).toBe(true);
      expect(signedArea(points)).toBeGreaterThan(0);
    }
  });

  it('mirrorPath keeps the winding of closed subpaths', () => {
    const d = closedPath(edge('100 100, 200 100'), edge('200 100, 150 200'));
    const [{ points }] = flattenBuiltPath(mirrorPath(d));
    expect(signedArea(points)).toBeGreaterThan(0);
  });
});

describe('path utilities', () => {
  it('translatePath moves every point', () => {
    expect(translatePath('M 0 0 C 1 2 3 4 5 6 L 7 8 Z', 10, 20)).toBe(
      'M 10 20 C 11 22 13 24 15 26 L 17 28 Z',
    );
  });

  it('builtPathBounds measures the curve, not the control points', () => {
    const b = builtPathBounds('M 0 0 C 0 100 100 100 100 0');
    expect(b.height).toBeCloseTo(75, 0);
  });

  it('offsetEdge moves to the left of travel (y down)', () => {
    const [a] = offsetEdge(edge('0 0, 10 0'), 5);
    expect(a[1]).toBeCloseTo(-5);
  });

  it('rejects path commands it did not write', () => {
    expect(() => translatePath('M 0 0 A 1 1 0 0 1 2 2', 1, 1)).toThrow(/unsupported/);
  });
});
