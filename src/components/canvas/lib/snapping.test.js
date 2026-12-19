import { describe, expect, it } from 'vitest';
import { buildSnapTargets, snapMove, snapPointToGrid, snapToGrid } from './snapping.js';

const artboard = { x: 0, y: 0, width: 1200, height: 1500 };

describe('snapToGrid', () => {
  it('rounds to the nearest multiple', () => {
    expect(snapToGrid(37, 20)).toBe(40);
    expect(snapToGrid(29, 20)).toBe(20);
    expect(snapToGrid(29, 0)).toBe(29);
  });
  it('snaps points only when snapping is on', () => {
    expect(snapPointToGrid({ x: 33, y: 58 }, { snap: true, size: 25 })).toEqual({ x: 25, y: 50 });
    expect(snapPointToGrid({ x: 33, y: 58 }, { snap: false, size: 25 })).toEqual({ x: 33, y: 58 });
  });
});

describe('buildSnapTargets', () => {
  it('adds the garment centre line and edges/centres of regions and motifs', () => {
    const t = buildSnapTargets({
      artboard,
      garmentBounds: { x: 200, y: 100, width: 800, height: 1300 },
      regionBounds: [{ x: 300, y: 200, width: 200, height: 400 }],
      motifBounds: [{ x: 700, y: 700, width: 100, height: 100 }],
    });
    expect(t.vertical[0]).toEqual({ value: 600, from: 0, to: 1500, kind: 'center' });
    expect(t.vertical.map((l) => l.value)).toEqual([600, 300, 400, 500, 700, 750, 800]);
    expect(t.horizontal.map((l) => l.value)).toEqual([200, 400, 600, 700, 750, 800]);
  });
});

describe('snapMove', () => {
  const bounds = { x: 100, y: 100, width: 100, height: 100 }; // centre 150,150
  const targets = buildSnapTargets({ artboard, regionBounds: [{ x: 300, y: 500, width: 200, height: 200 }] });

  it('snaps the moving centre to the garment centre line within the threshold', () => {
    const r = snapMove({ bounds, dx: 446, dy: 0, targets, threshold: 6 }); // centre → 596
    expect(r.dx).toBe(450);
    expect(r.guides).toHaveLength(1);
    expect(r.guides[0]).toMatchObject({ orientation: 'vertical', value: 600, kind: 'center', from: 0, to: 1500 });
  });

  it('snaps a left edge to a region edge and spans both rects', () => {
    const r = snapMove({ bounds, dx: 197, dy: 380, targets, threshold: 6 }); // left → 297, top → 480
    expect(r.dx).toBe(200);
    const v = r.guides.find((g) => g.orientation === 'vertical');
    expect(v.value).toBe(300);
    expect(v.from).toBe(480);
    expect(v.to).toBe(700);
  });

  it('does nothing outside the threshold', () => {
    const r = snapMove({ bounds, dx: 20, dy: 20, targets, threshold: 6 });
    expect(r).toEqual({ dx: 20, dy: 20, guides: [] });
  });

  it('falls back to the grid when no guide is near', () => {
    const r = snapMove({ bounds, dx: 13, dy: 7, targets, threshold: 6, grid: { snap: true, size: 50 } });
    // centre 163,157 → 150,150
    expect(r.dx).toBe(0);
    expect(r.dy).toBe(0);
  });

  it('prefers guides over the grid', () => {
    const r = snapMove({ bounds, dx: 448, dy: 0, targets, threshold: 6, grid: { snap: true, size: 70 } });
    expect(r.dx).toBe(450);
  });

  it('can turn guides off but keep the grid', () => {
    const r = snapMove({ bounds, dx: 446, dy: 0, targets, threshold: 6, guides: false });
    expect(r.dx).toBe(446);
    expect(r.guides).toEqual([]);
  });

  it('picks the closest of several candidate lines', () => {
    const t = buildSnapTargets({ artboard, motifBounds: [{ x: 403, y: 0, width: 10, height: 10 }] });
    // right edge 200+dx; motif left 403 vs centre line 600 for centre
    const r = snapMove({ bounds, dx: 201, dy: 0, targets: t, threshold: 6 }); // right → 401 (2 from 403)
    expect(r.dx).toBe(203);
  });
});
