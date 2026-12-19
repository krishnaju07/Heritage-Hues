import { describe, expect, it } from 'vitest';
import { PREVIEW_BAR_CLEARANCE, TOOLBAR_CLEARANCE, studioFitInsets } from './canvasInsets.js';

const tablet = { width: 968, height: 712 };

describe('studioFitInsets', () => {
  it('leaves the canvas default alone when nothing covers it', () => {
    expect(studioFitInsets(tablet, {})).toBeUndefined();
    expect(studioFitInsets(tablet, { left: 0, right: Number.NaN })).toBeUndefined();
  });

  it('adds the covered width on the panel side and keeps the toolbar clearance', () => {
    expect(studioFitInsets(tablet, { left: 288 })).toEqual({
      top: 36,
      right: 36,
      bottom: 36 + TOOLBAR_CLEARANCE,
      left: 36 + 288,
    });
    expect(studioFitInsets(tablet, { right: 296 }).right).toBe(36 + 296);
  });

  it('fits above a phone sheet covering the bottom', () => {
    expect(studioFitInsets({ width: 390, height: 676 }, { bottom: 450 })).toEqual({
      top: 20,
      right: 20,
      bottom: 20 + 450,
      left: 20,
    });
    expect(studioFitInsets({ width: 390, height: 676 }, { bottom: 10 }).bottom).toBe(
      20 + TOOLBAR_CLEARANCE,
    );
  });

  it('moves the clearance to the top in preview mode', () => {
    expect(studioFitInsets({ width: 1440, height: 900 }, { preview: true })).toEqual({
      top: 45 + PREVIEW_BAR_CLEARANCE,
      right: 45,
      bottom: 45,
      left: 45,
    });
  });

  it('clamps the breathing room between 16 and 48 px', () => {
    expect(studioFitInsets({ width: 200, height: 200 }, { left: 10 }).top).toBe(16);
    expect(studioFitInsets({ width: 3000, height: 2000 }, { left: 10 }).top).toBe(48);
  });

  it('waits for a measured canvas', () => {
    expect(studioFitInsets({ width: 0, height: 0 }, { left: 288 })).toBeUndefined();
  });
});
