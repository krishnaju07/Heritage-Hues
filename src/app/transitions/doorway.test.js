import { describe, expect, it } from 'vitest';
import { doorwayAt, doorwayClip, finalScale, framePath, initialDoorway } from './doorway.js';

const VW = 1440;
const VH = 900;

describe('doorway geometry', () => {
  it('starts as a centred, door-shaped opening inside the viewport', () => {
    const d = initialDoorway(VW, VH);
    expect(d.height).toBeGreaterThan(d.width);
    expect(d.x).toBeGreaterThan(0);
    expect(d.x + d.width).toBeLessThan(VW);
    expect(Math.abs(d.x + d.width / 2 - VW / 2)).toBeLessThan(0.01);
  });

  it('is unchanged at progress 0 and covers the viewport, posts included, at progress 1', () => {
    const start = initialDoorway(VW, VH);
    expect(doorwayAt(0, start, VW, VH)).toEqual(start);
    const end = doorwayAt(1, start, VW, VH);
    expect(end.x).toBeLessThan(0);
    expect(end.y).toBeLessThan(0);
    expect(end.x + end.width).toBeGreaterThan(VW);
    expect(end.y + end.height).toBeGreaterThan(VH);
    expect(doorwayClip(end, VW, VH)).toBe('inset(0.0px 0.0px 0.0px 0.0px)');
  });

  it('grows monotonically and clamps out-of-range progress', () => {
    const start = initialDoorway(VW, VH);
    const widths = [0, 0.25, 0.5, 0.75, 1].map((p) => doorwayAt(p, start, VW, VH).width);
    widths.slice(1).forEach((w, i) => expect(w).toBeGreaterThan(widths[i]));
    expect(doorwayAt(-1, start, VW, VH)).toEqual(start);
    expect(doorwayAt(2, start, VW, VH)).toEqual(doorwayAt(1, start, VW, VH));
    expect(finalScale(start, VW, VH)).toBeGreaterThan(1);
  });

  it('works on a phone viewport', () => {
    const start = initialDoorway(390, 844);
    expect(start.width).toBeLessThan(390);
    const end = doorwayAt(1, start, 390, 844);
    expect(end.width).toBeGreaterThan(390);
    expect(end.height).toBeGreaterThan(844);
  });

  it('draws the frame open at the threshold', () => {
    const d = framePath({ x: 100, y: 50, width: 200, height: 300 });
    expect(d.startsWith('M')).toBe(true);
    expect(d).toContain('V350.0');
    expect(d.endsWith('Z')).toBe(true);
  });
});
