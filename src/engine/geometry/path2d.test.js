import { afterEach, describe, expect, it, vi } from 'vitest';
import { setCanvasFactory } from '../canvas.js';
import { getPath2D, isPointInPath, resetHitContext } from './path2d.js';

class FakePath2D {
  constructor(d) {
    this.d = d;
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  setCanvasFactory(null);
  resetHitContext();
});

describe('getPath2D and isPointInPath with Path2D available', () => {
  it('caches one Path2D per path string', () => {
    vi.stubGlobal('Path2D', FakePath2D);
    expect(getPath2D('M0 0 L10 0 Z')).toBe(getPath2D('M0 0 L10 0 Z'));
    expect(getPath2D('M0 0 L10 0 Z').d).toBe('M0 0 L10 0 Z');
  });

  it('asks the shared context when it can hit-test', () => {
    vi.stubGlobal('Path2D', FakePath2D);
    const isPointInPathSpy = vi.fn(() => true);
    setCanvasFactory(() => ({ getContext: () => ({ isPointInPath: isPointInPathSpy }) }));
    resetHitContext();
    expect(isPointInPath('M0 0 H10 V10 H0 Z', 500, 500, { fillRule: 'evenodd' })).toBe(true);
    expect(isPointInPathSpy).toHaveBeenCalledWith(expect.any(FakePath2D), 500, 500, 'evenodd');
  });

  it('falls back to polygons when the context cannot hit-test (stub contexts)', () => {
    vi.stubGlobal('Path2D', FakePath2D);
    setCanvasFactory(() => ({ getContext: () => ({}) }));
    resetHitContext();
    expect(isPointInPath('M0 0 H10 V10 H0 Z', 5, 5)).toBe(true);
    expect(isPointInPath('M0 0 H10 V10 H0 Z', 50, 5)).toBe(false);
  });

  it('refuses to build Path2D objects where Path2D does not exist', () => {
    expect(() => getPath2D('M0 0')).toThrow(/Path2D/);
  });
});
