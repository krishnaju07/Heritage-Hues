import { describe, expect, it, vi } from 'vitest';

vi.mock('@/engine/garment', () => ({
  hitTestBorder: vi.fn((_garment, _view, _project, _x, y) => (y > 1300 ? 'hem-border' : null)),
  hitTestRegion: vi.fn((_garment, _view, x) => (x > 300 && x < 900 ? 'front-body' : null)),
}));

const { hitTestCanvas, hitToTarget, motifIdOfShape, sameHit } = await import('./hitTest.js');

const node = (className, name = '', id = '', parent = null) => ({
  getClassName: () => className,
  name: () => name,
  id: () => id,
  getParent: () => parent,
});

describe('motifIdOfShape', () => {
  it('finds the motif node above a shape', () => {
    const motif = node('Group', 'motif', 'mtf_abc123');
    const image = node('Image', '', '', motif);
    expect(motifIdOfShape(image)).toBe('mtf_abc123');
    expect(motifIdOfShape(node('Image'))).toBeNull();
  });
});

describe('hitTestCanvas', () => {
  const base = { garment: {}, view: 'front', project: {}, point: { x: 0, y: 0 } };
  it('prefers transformer handles and motifs from the Konva hit graph', () => {
    const transformer = node('Transformer');
    const anchor = node('Rect', 'top-left _anchor', '', transformer);
    expect(hitTestCanvas({ ...base, stage: { getIntersection: () => anchor }, garmentPoint: { x: 500, y: 500 } })).toEqual({ type: 'transformer' });
    const motif = node('Group', 'motif', 'mtf_abc123');
    expect(hitTestCanvas({ ...base, stage: { getIntersection: () => node('Image', '', '', motif) }, garmentPoint: { x: 500, y: 500 } })).toEqual({ type: 'motif', id: 'mtf_abc123' });
  });
  it('falls back to border bands, then regions, in garment units', () => {
    const stage = { getIntersection: () => null };
    expect(hitTestCanvas({ ...base, stage, garmentPoint: { x: 500, y: 1400 } })).toEqual({ type: 'border', id: 'hem-border' });
    expect(hitTestCanvas({ ...base, stage, garmentPoint: { x: 500, y: 600 } })).toEqual({ type: 'region', id: 'front-body' });
    expect(hitTestCanvas({ ...base, stage, garmentPoint: { x: 100, y: 600 } })).toEqual({ type: 'none' });
  });
  it('ignores points off the artboard and honours motifsOnly', () => {
    const stage = { getIntersection: () => null };
    expect(hitTestCanvas({ ...base, stage, garmentPoint: { x: -5, y: 600 } })).toEqual({ type: 'none' });
    expect(hitTestCanvas({ ...base, stage, garmentPoint: { x: 500, y: 600 }, motifsOnly: true })).toEqual({ type: 'none' });
  });
});

describe('hit helpers', () => {
  it('compares hits and maps them to editor targets', () => {
    expect(sameHit({ type: 'region', id: 'a' }, { type: 'region', id: 'a' })).toBe(true);
    expect(sameHit({ type: 'region', id: 'a' }, null)).toBe(false);
    expect(hitToTarget({ type: 'motif', id: 'm' })).toEqual({ type: 'motifs', ids: ['m'] });
    expect(hitToTarget({ type: 'border', id: 'b' })).toEqual({ type: 'border', id: 'b' });
    expect(hitToTarget({ type: 'transformer' })).toEqual({ type: 'none' });
  });
});
