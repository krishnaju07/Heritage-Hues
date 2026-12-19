import { describe, expect, it } from 'vitest';
import { TOOLBAR_CLEARANCE, overlayFitInsets } from './canvasInsets.js';

describe('overlayFitInsets', () => {
  it('leaves the canvas default alone when nothing covers it', () => {
    expect(overlayFitInsets({ width: 968, height: 712 }, {})).toBeUndefined();
    expect(overlayFitInsets({ width: 968, height: 712 }, { left: 0, right: Number.NaN })).toBeUndefined();
  });

  it('adds the covered width on the panel side', () => {
    expect(overlayFitInsets({ width: 968, height: 712 }, { left: 288 })).toEqual({
      top: 36,
      right: 36,
      bottom: 36 + TOOLBAR_CLEARANCE,
      left: 36 + 288,
    });
    expect(overlayFitInsets({ width: 968, height: 712 }, { right: 296 }).right).toBe(36 + 296);
  });

  it('clamps the breathing room between 16 and 48 px', () => {
    expect(overlayFitInsets({ width: 200, height: 200 }, { left: 10 }).top).toBe(16);
    expect(overlayFitInsets({ width: 3000, height: 2000 }, { left: 10 }).top).toBe(48);
  });

  it('waits for a measured canvas', () => {
    expect(overlayFitInsets({ width: 0, height: 0 }, { left: 288 })).toBeUndefined();
  });
});
