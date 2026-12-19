import { describe, expect, it } from 'vitest';
import { applyDragDelta, computeDragDelta, createMotifDrag, restoreDrag } from './motifDrag.js';

const node = () => {
  const n = { pos: null, position(p) { n.pos = p; } };
  return n;
};
const motif = (id, x, y, extra = {}) => ({ id, x, y, width: 100, height: 100, rotation: 0, visible: true, locked: false, ...extra });

describe('createMotifDrag', () => {
  it('skips locked and hidden motifs and returns null when nothing can move', () => {
    const motifs = [motif('a', 100, 100, { locked: true }), motif('b', 300, 300, { visible: false })];
    expect(createMotifDrag({ ids: ['a', 'b'], motifs, findNode: node })).toBeNull();
  });
  it('captures start positions, union bounds and targets from the other motifs', () => {
    const nodes = { a: node(), b: node() };
    const motifs = [motif('a', 100, 100), motif('b', 300, 100), motif('c', 900, 900)];
    const s = createMotifDrag({ ids: ['a', 'b'], motifs, findNode: (id) => nodes[id] });
    expect(s.nodes.map((n) => [n.id, n.x, n.y])).toEqual([['a', 100, 100], ['b', 300, 100]]);
    expect(s.bounds).toEqual({ x: 50, y: 50, width: 300, height: 100 });
    expect(s.targets.vertical.map((l) => l.value)).toEqual([600, 850, 900, 950]);
  });
});

describe('computeDragDelta', () => {
  const s = createMotifDrag({ ids: ['a'], motifs: [motif('a', 100, 100)], findNode: node });

  it('converts screen movement to garment units by the zoom', () => {
    const r = computeDragDelta(s, { start: { x: 0, y: 0 }, point: { x: 20, y: 40 }, zoom: 0.5 });
    expect(r.dx).toBe(40);
    expect(r.dy).toBe(80);
  });
  it('snaps to the garment centre line within 6 screen px', () => {
    // centre 100 → 600 needs dx 500 = 250 px at zoom 0.5; 2 px short still snaps
    const r = computeDragDelta(s, { start: { x: 0, y: 0 }, point: { x: 248, y: 0 }, zoom: 0.5 });
    expect(r.dx).toBe(500);
    expect(r.guides[0].kind).toBe('center');
  });
  it('lets ⌘/Ctrl bypass snapping', () => {
    const r = computeDragDelta(s, { start: { x: 0, y: 0 }, point: { x: 248, y: 0 }, zoom: 0.5, bypassSnap: true });
    expect(r.dx).toBe(496);
    expect(r.guides).toEqual([]);
  });
  it('locks to the dominant axis with Shift', () => {
    const r = computeDragDelta(s, { start: { x: 0, y: 0 }, point: { x: 50, y: 10 }, zoom: 1, shiftKey: true });
    expect(r.dy).toBe(0);
    expect(r.dx).toBe(50);
  });
  it('snaps the centre to the grid when grid snapping is on', () => {
    const r = computeDragDelta(s, { start: { x: 0, y: 0 }, point: { x: 37, y: 61 }, zoom: 1, grid: { snap: true, size: 50 }, snapGuides: false });
    expect(r.dx).toBe(50);
    expect(r.dy).toBe(50);
  });
});

describe('apply / restore', () => {
  it('moves nodes imperatively and puts them back', () => {
    const n = node();
    const s = createMotifDrag({ ids: ['a'], motifs: [motif('a', 10, 20)], findNode: () => n });
    applyDragDelta(s, { dx: 5, dy: -5 });
    expect(n.pos).toEqual({ x: 15, y: 15 });
    restoreDrag(s);
    expect(n.pos).toEqual({ x: 10, y: 20 });
  });
});
