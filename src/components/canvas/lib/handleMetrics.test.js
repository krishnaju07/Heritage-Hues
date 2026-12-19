import { describe, expect, it } from 'vitest';
import { HANDLE_SIZES, anchorHitRect, anchorName, anchorVisible, handleMetrics } from './handleMetrics.js';

const contains = (rect, x, y) => x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;

describe('handleMetrics', () => {
  it('gives coarse pointers 44 px targets with small squares', () => {
    const m = handleMetrics({ coarse: true, width: 300, height: 240 });
    expect(m.target).toBe(44);
    expect(m.size).toBe(HANDLE_SIZES.coarse.size);
    expect(m.size).toBeLessThan(16);
    expect(m.topBottomEdges).toBe(true);
    expect(m.sideEdges).toBe(true);
  });

  it('keeps fine pointers at the desktop size', () => {
    const m = handleMetrics({ coarse: false, width: 300, height: 300 });
    expect(m.size).toBe(9);
    expect(m.target).toBe(16);
    expect(m.rotateOffset).toBe(HANDLE_SIZES.fine.rotateOffset);
  });

  it('shrinks the squares and hides edge handles on a small selection', () => {
    const m = handleMetrics({ coarse: true, width: 44, height: 44 });
    expect(m.size).toBe(11);
    expect(m.target).toBe(44);
    expect(m.topBottomEdges).toBe(false);
    expect(m.sideEdges).toBe(false);
    expect(handleMetrics({ coarse: true, width: 12, height: 12 }).size).toBe(6);
  });

  it('decides edge handles per side', () => {
    const m = handleMetrics({ coarse: true, width: 200, height: 60 });
    expect(m.topBottomEdges).toBe(true);
    expect(m.sideEdges).toBe(false);
  });

  it('limits how far targets reach inside the box', () => {
    expect(handleMetrics({ coarse: true, width: 400, height: 400 }).reach).toBe(22);
    expect(handleMetrics({ coarse: true, width: 44, height: 44 }).reach).toBeCloseTo(8.8);
    // never less than half the visible square
    expect(handleMetrics({ coarse: true, width: 10, height: 10 }).reach).toBe(3);
  });

  it('accepts negative or missing sizes', () => {
    const m = handleMetrics({ coarse: false, width: -80, height: undefined });
    expect(m.size).toBe(6);
    expect(m.sideEdges).toBe(false);
  });
});

describe('anchors', () => {
  it('reads the anchor name from the Konva node name', () => {
    expect(anchorName('top-left _anchor')).toBe('top-left');
    expect(anchorName('rotater _anchor')).toBe('rotater');
    expect(anchorName(undefined)).toBe('');
  });

  it('hides only the edge handles that lack room', () => {
    const small = handleMetrics({ coarse: true, width: 44, height: 44 });
    expect(anchorVisible('top-center', small)).toBe(false);
    expect(anchorVisible('middle-right', small)).toBe(false);
    expect(anchorVisible('bottom-right', small)).toBe(true);
    expect(anchorVisible('rotater', small)).toBe(true);
  });

  it('centres targets on roomy selections', () => {
    const rect = anchorHitRect('bottom-right', handleMetrics({ coarse: true, width: 300, height: 300 }));
    expect(rect).toEqual({ x: -22, y: -22, width: 44, height: 44 });
  });

  it('pushes corner targets outward on small selections', () => {
    const m = handleMetrics({ coarse: true, width: 44, height: 44 });
    const rect = anchorHitRect('bottom-right', m);
    expect(rect.width).toBe(44);
    expect(rect.x).toBeCloseTo(-m.reach);
    expect(rect.y).toBeCloseTo(-m.reach);
    // a touch 12 px further out than the handle still lands on it
    expect(contains(rect, 12, 12)).toBe(true);
    // the target stops short of the motif's middle (22 px in from the corner)
    expect(contains(rect, -20, -20)).toBe(false);
  });

  it('pushes edge targets outward along their normal only', () => {
    const m = handleMetrics({ coarse: true, width: 60, height: 300 });
    const rect = anchorHitRect('middle-left', m);
    expect(rect.x).toBeCloseTo(m.reach - 44);
    expect(rect.y).toBe(-22);
  });

  it('keeps the rotate handle target centred', () => {
    const rect = anchorHitRect('rotater', handleMetrics({ coarse: true, width: 40, height: 40 }));
    expect(rect).toEqual({ x: -22, y: -22, width: 44, height: 44 });
  });
});
