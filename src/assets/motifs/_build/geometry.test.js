import { describe, expect, it } from 'vitest';
import {
  boundsOf,
  circle,
  fmt,
  insetPoints,
  lobed,
  mirrorX,
  offsetContour,
  paisley,
  petalRing,
  reverseContour,
  rotate,
  sampleContour,
  smooth,
  star,
  stroke,
  toPathData,
  transform,
} from './index.js';

const near = (a, b, tolerance = 0.05) => expect(Math.abs(a - b)).toBeLessThan(tolerance);

describe('path serialisation', () => {
  it('formats compact numbers without -0 or exponents', () => {
    expect(fmt(1.23456)).toBe('1.23');
    expect(fmt(-0.001)).toBe('0');
    expect(fmt(100)).toBe('100');
    expect(() => fmt(Number.NaN)).toThrow();
  });

  it('writes M/L/C/Z path data', () => {
    expect(toPathData(star(0, 0, 4, 10, 5))).toMatch(/^M0 -10(L-?[\d.]+ -?[\d.]+){7}Z$/);
    expect(toPathData([circle(0, 0, 5), circle(10, 10, 2)]).match(/M/g)).toHaveLength(2);
  });
});

describe('shapes and transforms', () => {
  it('builds circles with exact extents', () => {
    const b = boundsOf(circle(50, 50, 20));
    near(b.x, 30, 0.2);
    near(b.width, 40, 0.3);
  });

  it('rotates clockwise on screen (y down)', () => {
    const c = rotate(smooth([[10, 0], [20, 0]], { closed: false }), 90, 0, 0);
    near(c.start[0], 0);
    near(c.start[1], 10);
  });

  it('mirrors and reverses contours exactly', () => {
    const s = star(30, 30, 5, 20, 8);
    const m = transform(s, mirrorX(30));
    near(boundsOf(m).x, boundsOf(s).x, 0.01);
    const r = reverseContour(s);
    expect(r.segs).toHaveLength(s.segs.length + 1);
  });

  it('builds lobed outlines and rejects lobes that cannot touch', () => {
    const b = boundsOf(lobed(100, 100, 4, 40, 45));
    near(b.width, 170, 1);
    expect(() => lobed(0, 0, 8, 50, 5)).toThrow(/do not overlap/);
  });

  it('insets polygons by a uniform distance', () => {
    const inner = insetPoints([[0, 0], [100, 0], [100, 100], [0, 100]], 10);
    expect(inner).toEqual([[10, 10], [90, 10], [90, 90], [10, 90]].map(([x, y]) => [expect.closeTo(x, 6), expect.closeTo(y, 6)]));
  });
});

describe('curves', () => {
  it('samples evenly by arc length', () => {
    const pts = sampleContour(circle(0, 0, 10), 8);
    expect(pts).toHaveLength(8);
    pts.forEach((p) => near(Math.hypot(p.x, p.y), 10, 0.1));
  });

  it('offsets a closed curve inward by the requested distance', () => {
    const inner = offsetContour(circle(0, 0, 40), 6);
    sampleContour(inner, 24).forEach((p) => near(Math.hypot(p.x, p.y), 34, 0.6));
    expect(offsetContour(circle(0, 0, 4), 10)).toBeNull();
  });

  it('keeps paisley bands inside the outline', () => {
    const body = { x: 100, y: 100, height: 200 };
    const outer = boundsOf(paisley(body));
    const band = boundsOf(paisley({ ...body, inset: 0.3 }));
    expect(band.x).toBeGreaterThan(outer.x);
    expect(band.y).toBeGreaterThan(outer.y);
    expect(band.x + band.width).toBeLessThan(outer.x + outer.width);
  });

  it('builds closed tapered strokes and petal rings', () => {
    const s = stroke([[0, 0], [50, 10], [100, 0]], { width: 8 });
    expect(s.closed).toBe(true);
    expect(boundsOf(s).height).toBeLessThan(20);
    expect(petalRing({ x: 0, y: 0, count: 6, length: 10, width: 4 })).toHaveLength(6);
  });
});
