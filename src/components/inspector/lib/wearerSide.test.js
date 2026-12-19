import { describe, expect, it } from 'vitest';
import { GARMENTS } from '@/assets/garments';
import { wearerSideHint, wearerSideOf } from './wearerSide.js';

describe('wearerSideOf', () => {
  it('reads the side from sleeve and front-panel ids', () => {
    expect(wearerSideOf('left-sleeve')).toBe('left');
    expect(wearerSideOf('right-sleeve')).toBe('right');
    expect(wearerSideOf('front-left')).toBe('left');
    expect(wearerSideOf('front-right')).toBe('right');
  });

  it('ignores ids without exactly one side', () => {
    expect(wearerSideOf('front-body')).toBeNull();
    expect(wearerSideOf('cuffs')).toBeNull();
    expect(wearerSideOf('leftover')).toBeNull();
    expect(wearerSideOf('left-right')).toBeNull();
    expect(wearerSideOf(undefined)).toBeNull();
  });
});

describe('wearerSideHint', () => {
  it('hints only in the front view, where the sides look swapped', () => {
    expect(wearerSideHint('left-sleeve', 'front')).toBe('wearer’s left');
    expect(wearerSideHint('front-right', 'front')).toBe('wearer’s right');
    expect(wearerSideHint('left-sleeve', 'back')).toBeNull();
    expect(wearerSideHint('front-body', 'front')).toBeNull();
  });

  it('covers every sided piece in the real garment front views', () => {
    const sided = [];
    for (const garment of GARMENTS) {
      for (const region of garment.views.front.regions) {
        if (wearerSideHint(region.id, 'front')) sided.push(`${garment.id}:${region.id}`);
      }
    }
    expect(sided).toContain('kurta:left-sleeve');
    expect(sided).toContain('kurta:right-sleeve');
    expect(sided).toContain('jacket:front-left');
    expect(sided).toContain('jacket:front-right');
    // Every hinted piece is labelled with the same side, so the hint never contradicts the label.
    for (const entry of sided) {
      const [garmentId, regionId] = entry.split(':');
      const label = GARMENTS.find((g) => g.id === garmentId).regions.find((r) => r.id === regionId).label.toLowerCase();
      expect(label).toContain(wearerSideOf(regionId));
    }
  });
});
