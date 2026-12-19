import { describe, expect, it } from 'vitest';
import { arcToCubics } from './arc.js';

function cubicPoint([x0, y0], seg, t) {
  const [c1x, c1y, c2x, c2y, x, y] = seg;
  const mt = 1 - t;
  return [
    mt ** 3 * x0 + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t ** 3 * x,
    mt ** 3 * y0 + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t ** 3 * y,
  ];
}

/** Largest distance of the cubic approximation from the circle of radius r around (cx, cy). */
function maxRadialError(start, segments, cx, cy, r) {
  let worst = 0;
  let from = start;
  for (const seg of segments) {
    for (let t = 0; t <= 1; t += 0.05) {
      const [x, y] = cubicPoint(from, seg, t);
      worst = Math.max(worst, Math.abs(Math.hypot(x - cx, y - cy) - r));
    }
    from = [seg[4], seg[5]];
  }
  return worst;
}

describe('arcToCubics', () => {
  it('approximates a half circle within 0.03 % of the radius', () => {
    const segs = arcToCubics(0, 0, 100, 100, 0, 0, 1, 200, 0);
    expect(segs).toHaveLength(2);
    expect(segs.at(-1).slice(4)).toEqual([200, 0]);
    expect(maxRadialError([0, 0], segs, 100, 0, 100)).toBeLessThan(0.03);
  });

  it('honours the sweep flag (sweep 1 = positive angle = clockwise on screen with y down)', () => {
    const clockwise = arcToCubics(0, 0, 100, 100, 0, 0, 1, 200, 0);
    const counter = arcToCubics(0, 0, 100, 100, 0, 0, 0, 200, 0);
    // Clockwise from the left end passes over the top (y < 0).
    expect(cubicPoint([0, 0], clockwise[0], 1)[1]).toBeCloseTo(-100);
    expect(cubicPoint([0, 0], counter[0], 1)[1]).toBeCloseTo(100);
  });

  it('honours the large-arc flag', () => {
    // Quarter of a circle of radius 100 centred at (100, 100), from (0, 100) to (100, 0).
    const small = arcToCubics(0, 100, 100, 100, 0, 0, 1, 100, 0);
    const large = arcToCubics(0, 100, 100, 100, 0, 1, 0, 100, 0);
    expect(small).toHaveLength(1);
    expect(large).toHaveLength(3);
    expect(maxRadialError([0, 100], small, 100, 100, 100)).toBeLessThan(0.03);
    expect(maxRadialError([0, 100], large, 100, 100, 100)).toBeLessThan(0.03);
    // The long way round passes the far side of the circle.
    expect(Math.max(...large.map((s) => s[5]))).toBeCloseTo(200, 0);
  });

  it('scales radii up when they cannot reach the end point', () => {
    const segs = arcToCubics(0, 0, 10, 10, 0, 0, 1, 200, 0);
    expect(maxRadialError([0, 0], segs, 100, 0, 100)).toBeLessThan(0.03);
  });

  it('applies the x-axis rotation of an ellipse', () => {
    // Ellipse rx 100, ry 50 rotated 90°: half arc from (0,0) to (0,200) bulges 50 along x.
    const segs = arcToCubics(0, 0, 100, 50, 90, 0, 0, 0, 200);
    const mid = cubicPoint([0, 0], segs[0], 1);
    expect(Math.abs(mid[0])).toBeCloseTo(50, 1);
    expect(mid[1]).toBeCloseTo(100, 1);
  });

  it('returns null for zero radii and nothing for coincident end points', () => {
    expect(arcToCubics(0, 0, 0, 10, 0, 0, 1, 10, 10)).toBeNull();
    expect(arcToCubics(5, 5, 10, 10, 0, 0, 1, 5, 5)).toEqual([]);
  });
});
