import { describe, expect, it } from 'vitest';
import { flattenPath } from './flatten.js';
import { getCentroid, getPathBounds, getPathLength, getPointAtLength, samplePath } from './measure.js';
import { isPointInPath, isPointInPolygons } from './path2d.js';

const CIRCLE = 'M0 100 A100 100 0 1 1 200 100 A100 100 0 1 1 0 100 Z';

/** Distance from point p to segment ab. */
function segmentDistance(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

describe('flattenPath', () => {
  it.each([2, 0.5, 0.1])('keeps a cubic within tolerance %s of its polyline', (tolerance) => {
    const d = 'M0 0 C0 300 400 -200 400 100';
    const [{ points }] = flattenPath(d, { tolerance });
    let worst = 0;
    for (let i = 0; i <= 400; i += 1) {
      const t = i / 400;
      const mt = 1 - t;
      const p = [3 * mt * t * t * 400 + t ** 3 * 400, 3 * mt * mt * t * 300 + 3 * mt * t * t * -200 + t ** 3 * 100];
      let nearest = Infinity;
      for (let k = 1; k < points.length; k += 1) nearest = Math.min(nearest, segmentDistance(p, points[k - 1], points[k]));
      worst = Math.max(worst, nearest);
    }
    expect(worst).toBeLessThanOrEqual(tolerance);
  });

  it('uses fewer points for looser tolerances', () => {
    const fine = flattenPath(CIRCLE, { tolerance: 0.05 })[0].points.length;
    const coarse = flattenPath(CIRCLE, { tolerance: 2 })[0].points.length;
    expect(coarse).toBeLessThan(fine);
  });

  it('marks closed subpaths and does not repeat their first point', () => {
    const [line] = flattenPath('M0 0 L10 0 L10 10 Z');
    expect(line.closed).toBe(true);
    expect(line.points).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
    ]);
  });

  it('returns one polyline per subpath', () => {
    expect(flattenPath('M0 0 L10 0 M20 0 L30 0')).toHaveLength(2);
  });
});

describe('getPathBounds', () => {
  it('measures a circle exactly (extrema, not control points)', () => {
    const b = getPathBounds(CIRCLE);
    expect(b.x).toBeCloseTo(0, 5);
    expect(b.y).toBeCloseTo(0, 1);
    expect(b.width).toBeCloseTo(200, 5);
    expect(b.height).toBeCloseTo(200, 1);
  });

  it('includes cubic extrema but excludes far control points', () => {
    const b = getPathBounds('M0 0 C0 100 100 100 100 0');
    expect(b).toMatchObject({ x: 0, y: 0, width: 100 });
    expect(b.height).toBeCloseTo(75, 6);
  });

  it('returns a zero box for empty paths and a copy callers may change', () => {
    expect(getPathBounds('')).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    const b = getPathBounds('M0 0 L10 10');
    b.width = 99;
    expect(getPathBounds('M0 0 L10 10').width).toBe(10);
  });
});

describe('getPathLength', () => {
  it('measures lines, closing segments and circles', () => {
    expect(getPathLength('M0 0 L30 40')).toBeCloseTo(50, 9);
    expect(getPathLength('M0 0 H10 V10 H0 Z')).toBeCloseTo(40, 9);
    expect(getPathLength(CIRCLE)).toBeCloseTo(2 * Math.PI * 100, 1);
  });

  it('sums every subpath', () => {
    expect(getPathLength('M0 0 L10 0 M0 5 L10 5')).toBeCloseTo(20, 9);
  });
});

describe('samplePath and getPointAtLength', () => {
  it('spaces samples evenly along a curve', () => {
    const d = 'M0 100 C200 -100 400 300 600 100';
    const samples = samplePath(d, 25);
    const length = getPathLength(d);
    expect(samples).toHaveLength(Math.floor(length / 25) + 1);
    samples.forEach((s, i) => expect(s.distance).toBeCloseTo(i * 25, 9));
    for (let i = 1; i < samples.length; i += 1) {
      const chord = Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y);
      expect(chord).toBeGreaterThan(24.5);
      expect(chord).toBeLessThanOrEqual(25 + 1e-6);
    }
  });

  it('gives tangent angles in radians (clockwise positive, y down)', () => {
    const [right] = samplePath('M0 0 L100 0', 10, { start: 50 });
    expect(right.angle).toBeCloseTo(0, 9);
    const [down] = samplePath('M0 0 L0 100', 10, { start: 50 });
    expect(down.angle).toBeCloseTo(Math.PI / 2, 9);
    // On a circle traced clockwise from the left, the tangent is perpendicular to the radius.
    for (const s of samplePath(CIRCLE, 40)) {
      const radial = Math.atan2(s.y - 100, s.x - 100);
      const diff = Math.atan2(Math.sin(s.angle - radial), Math.cos(s.angle - radial));
      expect(Math.abs(Math.abs(diff) - Math.PI / 2)).toBeLessThan(0.02);
    }
  });

  it('starts at the given offset and skips samples before 0', () => {
    expect(samplePath('M0 0 L100 0', 30, { start: 10 }).map((s) => Math.round(s.x))).toEqual([10, 40, 70, 100]);
    expect(samplePath('M0 0 L100 0', 30, { start: -50 }).map((s) => Math.round(s.x))).toEqual([10, 40, 70, 100]);
  });

  it('rejects non-positive spacing and handles empty paths', () => {
    expect(() => samplePath('M0 0 L10 0', 0)).toThrow(RangeError);
    expect(samplePath('', 5)).toEqual([]);
    expect(getPointAtLength('', 5)).toBeNull();
  });

  it('clamps getPointAtLength to the path', () => {
    expect(getPointAtLength('M0 0 L100 0', 500)).toMatchObject({ x: 100, y: 0, distance: 100 });
    expect(getPointAtLength('M0 0 L100 0', -5)).toMatchObject({ x: 0, y: 0, distance: 0 });
  });
});

describe('getCentroid', () => {
  it('finds the area centroid of polygons and curves', () => {
    expect(getCentroid('M0 0 H100 V50 H0 Z')).toEqual([50, 25]);
    const [cx, cy] = getCentroid(CIRCLE);
    expect(cx).toBeCloseTo(100, 1);
    expect(cy).toBeCloseTo(100, 1);
  });

  it('treats an opposite-winding inner ring as a hole', () => {
    const d = 'M0 0 H100 V100 H0 Z M60 10 V90 H90 V10 Z';
    const [cx] = getCentroid(d);
    expect(cx).toBeLessThan(50);
  });

  it('falls back to the mean point for zero-area paths', () => {
    expect(getCentroid('M0 0 L10 0')).toEqual([5, 0]);
  });
});

describe('isPointInPath (polygon fallback without Path2D)', () => {
  it('tests inside and outside, including curves', () => {
    expect(isPointInPath(CIRCLE, 100, 100)).toBe(true);
    expect(isPointInPath(CIRCLE, 5, 5)).toBe(false);
    expect(isPointInPath(CIRCLE, 199, 100)).toBe(true);
    expect(isPointInPath(CIRCLE, Number.NaN, 0)).toBe(false);
  });

  it('respects the fill rule for holes', () => {
    const sameWinding = 'M0 0 H100 V100 H0 Z M25 25 H75 V75 H25 Z';
    expect(isPointInPath(sameWinding, 50, 50)).toBe(true);
    expect(isPointInPath(sameWinding, 50, 50, { fillRule: 'evenodd' })).toBe(false);
  });

  it('closes open subpaths like a fill does', () => {
    expect(isPointInPolygons(flattenPath('M0 0 L100 0 L100 100'), 90, 10)).toBe(true);
  });
});
