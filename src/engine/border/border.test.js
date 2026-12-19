import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setCanvasFactory } from '../canvas.js';
import { callsOf, createMockCanvas, createMockImage, drawCentre, MockContext } from '../pattern/mockCanvas.fixture.js';
import { bandOffset, buildBorderGeometry, removeLocalLoops } from './geometry.js';
import { borderRun, computeBorderPlacements } from './layout.js';
import { maxSliceBend, sliceRange, stripRun } from './strip.js';
import { paintBorder, renderBorderStrip } from './paint.js';
import { normalizeBorderLayer } from './style.js';

beforeAll(() => setCanvasFactory((w, h) => createMockCanvas(w, h)));
afterAll(() => setCanvasFactory(null));

const HEM = 'M0 100 L200 100';
const CIRCLE = 'M0 100 A100 100 0 1 1 200 100 A100 100 0 1 1 0 100 Z';
const ys = (points) => [...new Set(points.map((p) => Math.round(p[1] * 1000) / 1000))];
const radii = (points) => points.map((p) => Math.hypot(p[0] - 100, p[1] - 100));

describe('buildBorderGeometry', () => {
  it('places a left band on the left of travel with the path as its outer edge', () => {
    const g = buildBorderGeometry({ path: HEM, side: 'left' }, 20);
    expect(ys(g.outerEdge)).toEqual([100]);
    expect(ys(g.centerline)).toEqual([90]);
    expect(ys(g.innerEdge)).toEqual([80]);
    expect(g.length).toBeCloseTo(200, 9);
    expect(g.bandPath).toBe('M0 100L200 100L200 80L0 80Z');
  });

  it('places right and centred bands', () => {
    const right = buildBorderGeometry({ path: HEM, side: 'right' }, 20);
    expect([ys(right.outerEdge), ys(right.innerEdge)]).toEqual([[100], [120]]);
    const centre = buildBorderGeometry({ path: HEM, side: 'center' }, 20);
    expect([ys(centre.outerEdge), ys(centre.centerline), ys(centre.innerEdge)]).toEqual([[110], [100], [90]]);
    expect(bandOffset('center', 20, 0.5)).toBe(10);
  });

  it('follows curves: a closed circle gives a ring with concentric edges', () => {
    const g = buildBorderGeometry({ path: CIRCLE, side: 'center' }, 20);
    const outer = radii(g.outerEdge);
    const inner = radii(g.innerEdge);
    // Clockwise on screen: left of travel is outside, so the outer (right-hand) edge is inside.
    expect(Math.min(...outer)).toBeGreaterThan(89.8);
    expect(Math.max(...outer)).toBeLessThan(90.2);
    expect(Math.min(...inner)).toBeGreaterThan(109.8);
    expect(Math.max(...inner)).toBeLessThan(110.2);
    expect(g.length).toBeCloseTo(2 * Math.PI * 100, 0);
    expect(g.bandPath.match(/Z/g)).toHaveLength(2);
    expect(g.segments[0].closed).toBe(true);
  });

  it('keeps every subpath as its own segment (e.g. a pair of cuffs)', () => {
    const g = buildBorderGeometry({ path: 'M0 0 L100 0 M0 50 L60 50', side: 'left' }, 10);
    expect(g.segments).toHaveLength(2);
    expect(g.length).toBeCloseTo(160, 9);
    expect(g.bandPath.match(/M/g)).toHaveLength(2);
  });

  it('returns an empty geometry for empty paths or zero width', () => {
    expect(buildBorderGeometry({ path: '' }, 20).segments).toEqual([]);
    expect(buildBorderGeometry({ path: HEM }, 0).bandPath).toBe('');
  });

  it('cuts the loop an offset forms inside a tight bend', () => {
    const looped = [
      [0, 0],
      [10, 0],
      [12, 5],
      [8, 5],
      [10, -2],
      [20, -2],
    ];
    const cleaned = removeLocalLoops(looped);
    expect(cleaned.length).toBeLessThan(looped.length);
    expect(cleaned[0]).toEqual([0, 0]);
    expect(cleaned.at(-1)).toEqual([20, -2]);
  });
});

const motifLayer = (over = {}) => normalizeBorderLayer({ size: 0.5, spacing: 10, offset: 0, ...over });

describe('computeBorderPlacements', () => {
  const g = buildBorderGeometry({ path: HEM, side: 'left' }, 20);
  const band = { width: 20, side: 'left' };

  it('spaces motifs at size + spacing and centres the run on open paths', () => {
    const out = computeBorderPlacements(g.segments[0], motifLayer(), band);
    expect(out.map((p) => Math.round(p.x))).toEqual([10, 30, 50, 70, 90, 110, 130, 150, 170, 190]);
    expect(out.every((p) => Math.abs(p.y - 90) < 1e-6 && Math.abs(p.rotation) < 1e-6)).toBe(true);
  });

  it('offsets perpendicular towards the inner edge and adds rotation to the tangent', () => {
    const out = computeBorderPlacements(g.segments[0], motifLayer({ offset: 0.25, rotation: 30 }), band);
    expect(out[0].y).toBeCloseTo(85, 6);
    expect(out[0].rotation).toBeCloseTo(30, 6);
  });

  it('turns motifs to face the inner edge on right-hand bands', () => {
    const right = buildBorderGeometry({ path: HEM, side: 'right' }, 20);
    const [first] = computeBorderPlacements(right.segments[0], motifLayer({ offset: 0.25 }), { width: 20, side: 'right' });
    expect(first.rotation).toBeCloseTo(180, 6);
    expect(first.y).toBeCloseTo(115, 6);
  });

  it('alternate mirrors every other motif; mirror adds a reflected row', () => {
    const alt = computeBorderPlacements(g.segments[0], motifLayer({ arrangement: 'alternate', rotation: 20 }), band);
    expect(alt.map((p) => p.flipX).slice(0, 4)).toEqual([false, true, false, true]);
    expect(alt[1].rotation).toBeCloseTo(-20, 6);
    const mirror = computeBorderPlacements(g.segments[0], motifLayer({ arrangement: 'mirror', offset: 0.25 }), band);
    expect(mirror).toHaveLength(20);
    expect(mirror[1]).toMatchObject({ flipY: true });
    expect(mirror[1].y).toBeCloseTo(95, 6);
  });

  it('follows the tangent along curves and divides closed paths exactly', () => {
    const ring = buildBorderGeometry({ path: CIRCLE, side: 'center' }, 20);
    const out = computeBorderPlacements(ring.segments[0], motifLayer({ spacing: 5 }), { width: 20, side: 'center' });
    const run = borderRun(ring.length, 10, 5, true);
    expect(out).toHaveLength(run.count);
    for (const p of out) {
      // Up vector (sin r, −cos r) is the band's inner direction: outward, since left of travel is outside.
      const r = (p.rotation * Math.PI) / 180;
      const outward = [(p.x - 100) / 100, (p.y - 100) / 100];
      expect(Math.sin(r) * outward[0] - Math.cos(r) * outward[1]).toBeCloseTo(1, 2);
    }
  });

  it('accounts for rotation in the footprint along the path', () => {
    const upright = computeBorderPlacements(g.segments[0], motifLayer({ spacing: 0 }), { ...band, aspect: 3 });
    const turned = computeBorderPlacements(g.segments[0], motifLayer({ spacing: 0, rotation: 90 }), { ...band, aspect: 3 });
    expect(turned.length).toBeGreaterThan(upright.length * 2);
  });
});

describe('runs', () => {
  it('borderRun fits whole repeats on periodic paths and centres open ones', () => {
    expect(borderRun(200, 20, 10, true)).toEqual({ count: 7, step: 200 / 7, start: 100 / 7 });
    // 7 × 20 + 6 × 10 = 200: the run fills the path exactly, first centre at half a footprint.
    expect(borderRun(200, 20, 10, false)).toEqual({ count: 7, step: 30, start: 10 });
    expect(borderRun(210, 20, 10, false)).toEqual({ count: 7, step: 30, start: 15 });
    expect(borderRun(0, 20, 10, false).count).toBe(0);
  });

  it('stripRun stretches periodic tiles and centres a tile on open paths', () => {
    expect(stripRun(300, 40, 10, true)).toEqual({ period: 50, tileLength: 40, firstStart: 0 });
    const open = stripRun(300, 40, 10, false);
    expect(open.period).toBe(50);
    // Some tile starts at 150 − 20 = 130.
    expect((((130 - open.firstStart) % 50) + 50) % 50).toBeCloseTo(0, 9);
    expect(open.firstStart).toBeLessThanOrEqual(0);
  });
});

const STYLE = {
  visible: true,
  width: 20,
  background: '#6B1E2E',
  opacity: 0.9,
  lines: { outer: { visible: true, width: 2, color: '#a8823f', inset: 1 }, inner: { visible: true, width: 1, color: '#fff', inset: 0 } },
  layers: [{ id: 'l1', visible: true, mode: 'motif', source: { kind: 'motif', motifId: 'x' }, size: 0.5, spacing: 10 }],
};

describe('paintBorder', () => {
  it('paints background, then layers, then outer and inner lines', () => {
    const ctx = new MockContext(createMockCanvas(300, 300));
    const image = createMockImage(64, 64);
    const requests = [];
    paintBorder(ctx, {
      viewBorder: { path: HEM, side: 'left' },
      style: STYLE,
      scale: 2,
      getImage: (layer, px) => (requests.push(px), image),
    });
    const order = ctx.calls.filter((c) => ['fill', 'drawImage', 'stroke'].includes(c.name)).map((c) => c.name);
    expect(order[0]).toBe('fill');
    expect(order.at(-2)).toBe('stroke');
    expect(order.at(-1)).toBe('stroke');
    expect(order.filter((n) => n === 'drawImage')).toHaveLength(10);
    expect(requests[0]).toBe(20);
    const [fill] = callsOf(ctx, 'fill');
    expect(fill.style).toBe('#6b1e2e');
    expect(fill.alpha).toBeCloseTo(0.9, 9);
    const strokes = callsOf(ctx, 'stroke');
    expect(strokes.map((s) => [s.style, s.lineWidth])).toEqual([
      ['#a8823f', 2],
      ['#ffffff', 1],
    ]);
    // Outer line centre: 1 (inset) + 1 (half width) in from the hem at y = 100.
    const outerMoves = callsOf(ctx, 'moveTo').map((c) => c.args);
    expect(outerMoves.some(([, y]) => Math.abs(y - 98) < 1e-6)).toBe(true);
    expect(outerMoves.some(([, y]) => Math.abs(y - 80.5) < 1e-6)).toBe(true);
    const first = drawCentre(callsOf(ctx, 'drawImage')[0]);
    expect(first[0]).toBeCloseTo(10, 6);
    expect(first[1]).toBeCloseTo(90, 6);
  });

  it('skips layers whose image is not ready and paints nothing for hidden styles', () => {
    const ctx = new MockContext(createMockCanvas(300, 300));
    paintBorder(ctx, { viewBorder: { path: HEM, side: 'left' }, style: STYLE, getImage: () => null });
    expect(callsOf(ctx, 'drawImage')).toHaveLength(0);
    expect(callsOf(ctx, 'fill')).toHaveLength(1);
    const hidden = new MockContext(createMockCanvas(300, 300));
    paintBorder(hidden, { viewBorder: { path: HEM }, style: { ...STYLE, visible: false } });
    expect(hidden.calls).toHaveLength(0);
  });

  it('slices strip layers along curves and draws whole tiles on straight paths', () => {
    const image = createMockImage(200, 100);
    const strip = { ...STYLE, background: null, lines: {}, layers: [{ ...STYLE.layers[0], mode: 'strip', size: 1, spacing: 0 }] };
    const straight = new MockContext(createMockCanvas(300, 300));
    paintBorder(straight, { viewBorder: { path: HEM, side: 'left' }, style: strip, getImage: () => image });
    // 20-unit band, 2:1 artwork → 40-unit tiles: 5 whole tiles plus two partial ends.
    expect(callsOf(straight, 'drawImage').length).toBeLessThanOrEqual(7);
    const curved = new MockContext(createMockCanvas(300, 300));
    paintBorder(curved, { viewBorder: { path: 'M0 100 Q100 0 200 100', side: 'left' }, style: strip, getImage: () => image });
    expect(callsOf(curved, 'drawImage').length).toBeGreaterThan(callsOf(straight, 'drawImage').length * 8);
  });

  it('bends tall bands in finer steps so their edges stay within 0.6 device px', () => {
    expect(maxSliceBend(10, 1)).toBeCloseTo(0.06, 9);
    expect(maxSliceBend(48, 1)).toBeCloseTo(0.6 / 48, 9);
    expect(maxSliceBend(48, 3)).toBeCloseTo(0.6 / 144, 9);
    expect(maxSliceBend(5000, 4)).toBe(0.004);
  });

  it('slices adaptively: long slices on gentle stretches, < 1° per slice in bends', () => {
    const gentle = buildBorderGeometry({ path: 'M0 100 C400 98 800 102 1200 100', side: 'left' }, 20).segments[0];
    // Nearly straight: the length cap decides (1200 / 2⁴ = 75 ≤ 100), not the bend.
    expect(sliceRange(gentle, 'left', 0, gentle.length, 100)).toHaveLength(16);
    const tight = buildBorderGeometry({ path: 'M0 100 Q100 0 200 100', side: 'left' }, 20).segments[0];
    const slices = sliceRange(tight, 'left', 0, tight.length, 12);
    expect(slices.every((s) => s.bend <= 0.016 && s.u1 - s.u0 <= 12)).toBe(true);
    // Slices tile the range exactly.
    slices.forEach((s, i) => i > 0 && expect(s.u0).toBe(slices[i - 1].u1));
    expect(slices.at(-1).u1).toBe(tight.length);
  });
});

describe('renderBorderStrip', () => {
  it('renders a straight band of length × width at the scale', () => {
    const canvas = renderBorderStrip(STYLE, { length: 300, scale: 2, getImage: () => createMockImage(64, 64) });
    expect([canvas.width, canvas.height]).toEqual([600, 40]);
    // Periodic: 300 / 20 = 15 motifs, evenly divided.
    expect(callsOf(canvas.context, 'drawImage')).toHaveLength(15);
  });
});
