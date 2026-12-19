import { describe, expect, it } from 'vitest';
import { computePlacement, transformOriginFor } from './placement.js';

const viewport = { width: 1000, height: 800 };
const floating = { width: 200, height: 150 };

describe('computePlacement', () => {
  it('places below the anchor, aligned to its start', () => {
    const result = computePlacement({ anchor: { x: 100, y: 100, width: 80, height: 32 }, floating, viewport, side: 'bottom', align: 'start', offset: 6 });
    expect(result).toMatchObject({ x: 100, y: 138, side: 'bottom', align: 'start' });
  });

  it('centres and end-aligns along the edge', () => {
    const anchor = { x: 400, y: 100, width: 100, height: 40 };
    expect(computePlacement({ anchor, floating, viewport, side: 'bottom', align: 'center', offset: 0 }).x).toBe(350);
    expect(computePlacement({ anchor, floating, viewport, side: 'bottom', align: 'end', offset: 0 }).x).toBe(300);
    expect(computePlacement({ anchor, floating, viewport, side: 'right', align: 'start', offset: 4 })).toMatchObject({ x: 504, y: 100 });
  });

  it('flips to the opposite side when there is no room', () => {
    const anchor = { x: 100, y: 700, width: 80, height: 32 };
    const result = computePlacement({ anchor, floating, viewport, side: 'bottom', align: 'start', offset: 6 });
    expect(result.side).toBe('top');
    expect(result.y).toBe(700 - 6 - 150);
  });

  it('keeps the preferred side when the opposite side is even tighter', () => {
    const tall = { width: 200, height: 780 };
    const anchor = { x: 100, y: 300, width: 80, height: 32 };
    const result = computePlacement({ anchor, floating: tall, viewport, side: 'bottom', offset: 6 });
    expect(result.side).toBe('bottom');
    expect(result.availableHeight).toBe(800 - 332 - 6 - 8);
  });

  it('shifts along the edge to stay inside the viewport', () => {
    const anchor = { x: 960, y: 100, width: 30, height: 30 };
    const result = computePlacement({ anchor, floating, viewport, side: 'bottom', align: 'start', padding: 8 });
    expect(result.x).toBe(1000 - 200 - 8);
    const left = computePlacement({ anchor: { x: 2, y: 100, width: 30, height: 30 }, floating, viewport, side: 'bottom', align: 'end', padding: 8 });
    expect(left.x).toBe(8);
  });

  it('can turn flip and shift off', () => {
    const anchor = { x: 960, y: 700, width: 30, height: 30 };
    const result = computePlacement({ anchor, floating, viewport, side: 'bottom', align: 'start', flip: false, shift: false, offset: 0 });
    expect(result).toMatchObject({ x: 960, y: 730, side: 'bottom' });
  });

  it('treats unknown sides and aligns as defaults', () => {
    const result = computePlacement({ anchor: { x: 100, y: 100, width: 100, height: 20 }, floating, viewport, side: 'diagonal', align: 'middle', offset: 0 });
    expect(result).toMatchObject({ side: 'bottom', align: 'center' });
  });
});

describe('transformOriginFor', () => {
  it('grows the overlay out of its anchor', () => {
    expect(transformOriginFor('bottom', 'start')).toBe('left top');
    expect(transformOriginFor('top', 'end')).toBe('right bottom');
    expect(transformOriginFor('right', 'center')).toBe('left center');
    expect(transformOriginFor('left', 'start')).toBe('right top');
  });
});
