import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setCanvasFactory } from '../canvas.js';
import { callsOf, createMockCanvas, createMockImage, drawCentre, MockContext } from './mockCanvas.fixture.js';
import { clearTileCache, renderTile } from './renderTile.js';
import { paintPrintLayer } from './paint.js';
import { exportTile } from './exportTile.js';
import { clearWarpCache, flareSourcePoint, pleatBreakpoints, pleatSourceOffset } from './warp.js';
import { releaseScratch } from './scratch.js';

beforeAll(() => setCanvasFactory((w, h) => createMockCanvas(w, h)));
afterAll(() => setCanvasFactory(null));
beforeEach(() => {
  clearTileCache();
  clearWarpCache();
  releaseScratch();
});

const image = createMockImage(256, 256);
const BOUNDS = { x: 100, y: 100, width: 400, height: 500 };
const ctxFor = () => new MockContext(createMockCanvas(800, 800));

describe('renderTile', () => {
  it('renders an integer-pixel tile at the pixel scale and caches it', () => {
    const l = { repeat: 'grid', size: 80, spacingX: 20, spacingY: 20 };
    const tile = renderTile(l, image, 1.5);
    expect([tile.width, tile.height]).toEqual([150, 150]);
    expect(renderTile(l, image, 1.5)).toBe(tile);
    expect(renderTile(l, image, 2)).not.toBe(tile);
  });

  it('draws wrapped copies of motifs that cross tile edges (diamond corner → 4 copies)', () => {
    const tile = renderTile({ repeat: 'diamond', size: 80, spacingX: 20, spacingY: 20 }, image, 1);
    const draws = callsOf(tile.context, 'drawImage').map(drawCentre);
    const corners = draws.filter(([x, y]) => Math.abs(x % 100) < 1e-6 && Math.abs(y % 100) < 1e-6);
    expect(corners.map((p) => p.map(Math.round)).sort()).toEqual([
      [0, 0],
      [0, 100],
      [100, 0],
      [100, 100],
    ]);
    expect(draws.some(([x, y]) => Math.round(x) === 50 && Math.round(y) === 50)).toBe(true);
  });

  it('does not wrap motifs that sit inside the tile', () => {
    const tile = renderTile({ repeat: 'grid', size: 40, spacingX: 60, spacingY: 60 }, image, 1);
    expect(callsOf(tile.context, 'drawImage')).toHaveLength(1);
  });

  it('rejects non-tiling repeats and missing images', () => {
    expect(() => renderTile({ repeat: 'single' }, image, 1)).toThrow(RangeError);
    expect(() => renderTile({ repeat: 'grid' }, null, 1)).toThrow(TypeError);
  });
});

describe('paintPrintLayer', () => {
  it('fills tiling repeats with a CanvasPattern rotated by grain + angle around the region centre', () => {
    const ctx = ctxFor();
    const layer = { repeat: 'grid', size: 80, spacingX: 20, spacingY: 20, angle: 30, opacity: 0.5, blend: 'multiply' };
    paintPrintLayer(ctx, { layer, bounds: BOUNDS, grain: 15, scale: 2, image });
    const [fill] = callsOf(ctx, 'fillRect');
    expect(fill.args).toEqual([100, 100, 400, 500]);
    expect(fill.alpha).toBe(0.5);
    expect(fill.op).toBe('multiply');
    expect(fill.style.repetition).toBe('repeat');
    const m = fill.style.transform;
    // Tile px → garment units: a 100-unit cell is 200 px at scale 2, turned by 15° + 30°.
    expect(Math.atan2(m.b, m.a) * (180 / Math.PI)).toBeCloseTo(45, 6);
    expect(Math.hypot(m.a, m.b)).toBeCloseTo(0.5, 6);
    // The tile's motif (tile px 100, 100) lands on the region centre.
    expect(m.a * 100 + m.c * 100 + m.e).toBeCloseTo(300, 6);
    expect(m.b * 100 + m.d * 100 + m.f).toBeCloseTo(350, 6);
    expect(ctx.globalAlpha).toBe(1);
    expect(ctx.globalCompositeOperation).toBe('source-over');
  });

  it('draws non-tiling placements directly, turned by grain + angle', () => {
    const ctx = ctxFor();
    const layer = { repeat: 'single', size: 100, rotation: 10, angle: 20, single: { x: 0.5, y: 0.5 }, offsetX: 30 };
    paintPrintLayer(ctx, { layer, bounds: BOUNDS, grain: 0, scale: 1, image });
    const [draw] = callsOf(ctx, 'drawImage');
    const [x, y] = drawCentre(draw);
    // Offset 30 along the pattern's x axis, which is turned 20°.
    expect(x).toBeCloseTo(300 + 30 * Math.cos(Math.PI / 9), 6);
    expect(y).toBeCloseTo(350 + 30 * Math.sin(Math.PI / 9), 6);
    expect(Math.atan2(draw.matrix[1], draw.matrix[0]) * (180 / Math.PI)).toBeCloseTo(30, 6);
  });

  it('culls scatter motifs outside the region', () => {
    const ctx = ctxFor();
    const layer = { repeat: 'scatter', size: 40, scatter: { seed: 3, density: 0.6, jitter: 0.5 } };
    paintPrintLayer(ctx, { layer, bounds: BOUNDS, scale: 1, image });
    const centres = callsOf(ctx, 'drawImage').map(drawCentre);
    expect(centres.length).toBeGreaterThan(20);
    for (const [x, y] of centres) {
      expect(x).toBeGreaterThan(BOUNDS.x - 30);
      expect(x).toBeLessThan(BOUNDS.x + BOUNDS.width + 30);
      expect(y).toBeGreaterThan(BOUNDS.y - 30);
      expect(y).toBeLessThan(BOUNDS.y + BOUNDS.height + 30);
    }
  });

  it('draws nothing for hidden layers, transparent layers, missing images or bad bounds', () => {
    for (const options of [
      { layer: { visible: false }, bounds: BOUNDS, image },
      { layer: { opacity: 0 }, bounds: BOUNDS, image },
      { layer: {}, bounds: BOUNDS, image: null },
      { layer: {}, bounds: { x: 0, y: 0, width: 0, height: 10 }, image },
    ]) {
      const ctx = ctxFor();
      paintPrintLayer(ctx, options);
      expect(ctx.calls).toHaveLength(0);
    }
  });

  it('remaps through a flare warp into one output image covering the region', () => {
    const ctx = ctxFor();
    const warp = { type: 'flare', apex: [300, 0], spread: 0.6 };
    paintPrintLayer(ctx, { layer: { repeat: 'grid', size: 60 }, bounds: BOUNDS, warp, scale: 0.5, image });
    const draws = callsOf(ctx, 'drawImage');
    expect(draws).toHaveLength(1);
    expect(draws[0].args.slice(1)).toEqual([100, 100, 400, 500]);
  });

  it('reuses a cached warp output when the layer has not changed', () => {
    const warp = { type: 'flare', apex: [300, 0], spread: 0.6 };
    const layer = { repeat: 'grid', size: 60 };
    const first = ctxFor();
    paintPrintLayer(first, { layer, bounds: BOUNDS, warp, scale: 0.5, image });
    const second = ctxFor();
    paintPrintLayer(second, { layer: { ...layer, opacity: 0.5 }, bounds: BOUNDS, warp, scale: 0.5, image });
    expect(callsOf(second, 'drawImage')[0].args[0]).toBe(callsOf(first, 'drawImage')[0].args[0]);
    const third = ctxFor();
    paintPrintLayer(third, { layer: { ...layer, size: 61 }, bounds: BOUNDS, warp, scale: 0.5, image });
    expect(callsOf(third, 'drawImage')[0].args[0]).not.toBe(callsOf(first, 'drawImage')[0].args[0]);
  });

  it('remaps through a drape warp in the pleat frame', () => {
    const ctx = ctxFor();
    const warp = { type: 'drape', angle: 0, amount: 0.5 };
    paintPrintLayer(ctx, { layer: { repeat: 'grid', size: 60 }, bounds: BOUNDS, warp, scale: 0.5, image });
    const [draw] = callsOf(ctx, 'drawImage');
    expect(draw.args.slice(1)).toEqual([-200, -250, 400, 500]);
    [1, 0, 0, 1, 300, 350].forEach((v, i) => expect(draw.matrix[i]).toBeCloseTo(v, 9));
  });
});

describe('warp maps', () => {
  it('flare is the identity at spread 0 and continuous across the apex line', () => {
    expect(flareSourcePoint(120, 340, 100, 100, 0)).toEqual([120, 340]);
    const below = flareSourcePoint(250, 100.0001, 100, 100, 0.8);
    const above = flareSourcePoint(250, 99.9999, 100, 100, 0.8);
    expect(below[0]).toBeCloseTo(above[0], 2);
    expect(below[1]).toBeCloseTo(above[1], 2);
  });

  it('flare turns rows into arcs: points at one radius sample one source row at full spread', () => {
    const ys = [0, 30, 60, 85].map((deg) => {
      const a = (deg * Math.PI) / 180;
      return flareSourcePoint(100 + 200 * Math.sin(a), 100 + 200 * Math.cos(a), 100, 100, 1)[1];
    });
    for (const y of ys) expect(y).toBeCloseTo(300, 6);
  });

  it('pleats fold away (compression − 1) of cloth per pleat, monotonically and continuously', () => {
    const period = 50;
    const c = 1.8;
    expect(pleatSourceOffset(0, period, 1)).toBe(0);
    expect(pleatSourceOffset(137, period, 1)).toBeCloseTo(137, 9);
    expect(pleatSourceOffset(100, period, c)).toBeCloseTo(100 * c, 9);
    let last = -1;
    for (let v = 0; v <= 200; v += 0.25) {
      const u = pleatSourceOffset(v, period, c);
      expect(u).toBeGreaterThan(last);
      last = u;
    }
    expect(pleatSourceOffset(49.9999, period, c)).toBeCloseTo(pleatSourceOffset(50, period, c), 3);
  });

  it('places pleat strip edges densely only where the fold compresses', () => {
    const edges = pleatBreakpoints(56, 1.96, 0.2, 48);
    expect(edges[0]).toBe(0);
    expect(edges.at(-1)).toBe(56);
    const widths = edges.slice(1).map((e, i) => e - edges[i]);
    expect(widths[0]).toBeGreaterThan(widths.at(-1) * 3);
    for (let i = 1; i < edges.length; i += 1) {
      const mid = (edges[i - 1] + edges[i]) / 2;
      const linear = (pleatSourceOffset(edges[i - 1], 56, 1.96) + pleatSourceOffset(edges[i], 56, 1.96)) / 2;
      expect(Math.abs(pleatSourceOffset(mid, 56, 1.96) - linear)).toBeLessThanOrEqual(0.2 + 1e-9);
    }
  });
});

describe('exportTile', () => {
  it('repeats the tile to be nearly square at the requested pixel size', () => {
    const canvas = exportTile({ repeat: 'half-drop', size: 80, spacingX: 20, spacingY: 20 }, { pixelSize: 1024, image });
    expect([canvas.width, canvas.height]).toEqual([1024, 1024]);
    expect(callsOf(canvas.context, 'drawImage')).toHaveLength(2);
  });

  it('fills the background when given and clamps the pixel size', () => {
    const canvas = exportTile({ repeat: 'grid', size: 80 }, { pixelSize: 99999, image, background: '#F4EFE6' });
    expect(canvas.width).toBe(4096);
    expect(canvas.context.calls[0]).toMatchObject({ name: 'fillRect' });
  });

  it('exports scatter as a seamless periodic tile and radial as a centred composition', () => {
    const scatter = exportTile({ repeat: 'scatter', size: 60, scatter: { seed: 4, density: 0.5, jitter: 0.5 } }, { pixelSize: 512, image });
    expect(Math.abs(scatter.width - scatter.height)).toBeLessThan(10);
    expect(callsOf(scatter.context, 'drawImage').length).toBeGreaterThan(56);
    const radial = exportTile({ repeat: 'radial', size: 60, radial: { count: 6, rings: 1 } }, { pixelSize: 512, image });
    expect([radial.width, radial.height]).toEqual([512, 512]);
    expect(callsOf(radial.context, 'drawImage')).toHaveLength(6);
  });
});
