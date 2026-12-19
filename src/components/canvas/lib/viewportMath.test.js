import { describe, expect, it } from 'vitest';
import { ZOOM_LIMITS as STORE_ZOOM_LIMITS } from '@/stores/editorStore.js';
import {
  ARTBOARD_BOUNDS,
  ZOOM_LIMITS,
  clampZoom,
  fitViewport,
  garmentToScreen,
  pinchViewport,
  sameViewport,
  screenToGarment,
  stepZoom,
  wheelPanDelta,
  wheelZoomFactor,
  zoomAroundPoint,
  zoomPercent,
} from './viewportMath.js';

const view = { zoom: 0.5, pan: { x: 100, y: 40 } };

describe('screen ↔ garment', () => {
  it('round-trips a point', () => {
    const g = screenToGarment({ x: 400, y: 340 }, view);
    expect(g).toEqual({ x: 600, y: 600 });
    expect(garmentToScreen(g, view)).toEqual({ x: 400, y: 340 });
  });
});

describe('zoomAroundPoint', () => {
  it('keeps the garment point under the anchor fixed', () => {
    const anchor = { x: 523, y: 211 };
    const before = screenToGarment(anchor, view);
    const next = zoomAroundPoint(view, 2, anchor);
    expect(next.zoom).toBe(2);
    const after = screenToGarment(anchor, next);
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
  });
});

describe('ZOOM_LIMITS', () => {
  it('matches the editor store', () => {
    expect(ZOOM_LIMITS).toEqual(STORE_ZOOM_LIMITS);
  });
});

describe('clampZoom', () => {
  it('limits to 25–800 %', () => {
    expect(clampZoom(0.1)).toBe(ZOOM_LIMITS.min);
    expect(clampZoom(20)).toBe(ZOOM_LIMITS.max);
    expect(clampZoom(1.3)).toBe(1.3);
  });
  it('relaxes the minimum to the fit zoom on tiny screens', () => {
    expect(clampZoom(0.1, 0.18)).toBe(0.18);
    expect(clampZoom(0.1, 0.4)).toBe(ZOOM_LIMITS.min);
  });
  it('handles non-numbers', () => {
    expect(clampZoom(Number.NaN)).toBe(ZOOM_LIMITS.min);
  });
});

describe('fitViewport', () => {
  it('fits the artboard inside the insets and centres it', () => {
    const size = { width: 1000, height: 800 };
    const insets = { top: 20, right: 20, bottom: 80, left: 20 };
    const fit = fitViewport(size, ARTBOARD_BOUNDS, insets);
    expect(fit.zoom).toBeCloseTo(700 / 1500, 9);
    const topLeft = garmentToScreen({ x: 0, y: 0 }, fit);
    const bottomRight = garmentToScreen({ x: 1200, y: 1500 }, fit);
    expect(topLeft.y).toBeCloseTo(20, 6);
    expect(bottomRight.y).toBeCloseTo(720, 6);
    expect((topLeft.x + bottomRight.x) / 2).toBeCloseTo(500, 6);
  });
  it('fits arbitrary bounds (centre on a region) with a max zoom', () => {
    const fit = fitViewport({ width: 800, height: 600 }, { x: 100, y: 100, width: 10, height: 10 }, { top: 0, right: 0, bottom: 0, left: 0 }, { maxZoom: 4 });
    expect(fit.zoom).toBe(4);
    const c = garmentToScreen({ x: 105, y: 105 }, fit);
    expect(c.x).toBeCloseTo(400, 6);
    expect(c.y).toBeCloseTo(300, 6);
  });
});

describe('stepZoom', () => {
  it('moves to the next step in each direction', () => {
    expect(stepZoom(1, 1)).toBe(1.25);
    expect(stepZoom(1, -1)).toBe(0.75);
    expect(stepZoom(0.8, 1)).toBe(1);
    expect(stepZoom(0.8, -1)).toBe(0.75);
  });
  it('stops at the limits', () => {
    expect(stepZoom(8, 1)).toBe(ZOOM_LIMITS.max);
    expect(stepZoom(0.25, -1)).toBe(ZOOM_LIMITS.min);
  });
});

describe('wheel', () => {
  it('zooms in for negative delta and out for positive', () => {
    expect(wheelZoomFactor(-100)).toBeGreaterThan(1);
    expect(wheelZoomFactor(100)).toBeLessThan(1);
    expect(wheelZoomFactor(100) * wheelZoomFactor(-100)).toBeCloseTo(1, 9);
  });
  it('caps huge deltas', () => {
    expect(wheelZoomFactor(10000)).toBeCloseTo(wheelZoomFactor(120), 9);
  });
  it('treats line mode as 16 px lines', () => {
    expect(wheelZoomFactor(3, 1)).toBeCloseTo(wheelZoomFactor(48, 0), 9);
  });
  it('pans opposite to scroll, shift turns vertical into horizontal', () => {
    expect(wheelPanDelta({ deltaX: 10, deltaY: 20 })).toEqual({ x: -10, y: -20 });
    expect(wheelPanDelta({ deltaX: 0, deltaY: 20, shiftKey: true })).toEqual({ x: -20, y: 0 });
  });
});

describe('pinchViewport', () => {
  it('doubles the zoom when the fingers spread to twice the distance', () => {
    const start = { zoom: 0.5, pan: { x: 0, y: 0 } };
    const next = pinchViewport(start, [{ x: 100, y: 100 }, { x: 200, y: 100 }], [{ x: 50, y: 100 }, { x: 250, y: 100 }]);
    expect(next.zoom).toBeCloseTo(1, 9);
    // the garment point under the midpoint stays under the midpoint
    const g0 = screenToGarment({ x: 150, y: 100 }, start);
    const g1 = screenToGarment({ x: 150, y: 100 }, next);
    expect(g1.x).toBeCloseTo(g0.x, 9);
  });
  it('pans with the midpoint', () => {
    const start = { zoom: 1, pan: { x: 0, y: 0 } };
    const next = pinchViewport(start, [{ x: 0, y: 0 }, { x: 100, y: 0 }], [{ x: 30, y: 40 }, { x: 130, y: 40 }]);
    expect(next.zoom).toBeCloseTo(1, 9);
    expect(next.pan).toEqual({ x: 30, y: 40 });
  });
});

describe('helpers', () => {
  it('compares viewports and formats percent', () => {
    expect(sameViewport(view, { zoom: 0.5, pan: { x: 100.1, y: 40 } })).toBe(true);
    expect(sameViewport(view, { zoom: 0.6, pan: { x: 100, y: 40 } })).toBe(false);
    expect(zoomPercent(0.666)).toBe(67);
  });
});
