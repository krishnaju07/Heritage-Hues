import { describe, expect, it } from 'vitest';
import { getMotifSlots, getSourceName, getSourceSlots, resizeInstance, sameSource } from './sources.js';

const motif = {
  id: 'ajrakh-rosette',
  name: 'Rosette',
  shapes: [
    { d: 'M0 0', fill: 'primary' },
    { d: 'M0 0', fill: 'none', stroke: 'ink' },
    { d: 'M0 0', fill: 'accent' },
  ],
  defaultColors: { primary: '#aa0000', secondary: '#00aa00', accent: '#0000aa', ink: '#111111' },
};
const assets = {
  ast_raster: { id: 'ast_raster', name: 'temple.png', kind: 'raster' },
  ast_vector: { id: 'ast_vector', name: 'vine.svg', kind: 'vector', colors: ['#111111', '#222222', '#333333', '#444444', '#555555'] },
};
const lookups = { getMotif: (id) => (id === motif.id ? motif : null), getAsset: (id) => assets[id] ?? null };

describe('getMotifSlots', () => {
  it('lists only painted slots in slot order', () => {
    expect(getMotifSlots(motif)).toEqual(['primary', 'accent', 'ink']);
    expect(getMotifSlots(null)).toEqual([]);
  });
});

describe('getSourceSlots', () => {
  it('describes library motif slots with their defaults', () => {
    expect(getSourceSlots({ kind: 'motif', motifId: 'ajrakh-rosette' }, lookups)).toEqual([
      { slot: 'primary', label: 'Primary', defaultColor: '#aa0000' },
      { slot: 'accent', label: 'Accent', defaultColor: '#0000aa' },
      { slot: 'ink', label: 'Ink', defaultColor: '#111111' },
    ]);
  });

  it('offers a single tint for raster uploads', () => {
    expect(getSourceSlots({ kind: 'asset', assetId: 'ast_raster' }, lookups)).toEqual([
      { slot: 'primary', label: 'Tint', defaultColor: null },
    ]);
  });

  it('maps up to four vector colours to slots', () => {
    const slots = getSourceSlots({ kind: 'asset', assetId: 'ast_vector' }, lookups);
    expect(slots.map((s) => s.slot)).toEqual(['primary', 'secondary', 'accent', 'ink']);
    expect(slots[3].defaultColor).toBe('#444444');
  });

  it('returns nothing for unknown sources', () => {
    expect(getSourceSlots({ kind: 'asset', assetId: 'ast_missing' }, lookups)).toEqual([]);
    expect(getSourceSlots(null, lookups)).toEqual([]);
  });
});

describe('getSourceName and sameSource', () => {
  it('names motifs and uploads', () => {
    expect(getSourceName({ kind: 'motif', motifId: 'ajrakh-rosette' }, lookups)).toBe('Rosette');
    expect(getSourceName({ kind: 'asset', assetId: 'ast_raster' }, lookups)).toBe('temple.png');
    expect(getSourceName({ kind: 'motif', motifId: 'nope' }, lookups)).toBe('Missing motif');
  });

  it('compares sources by kind and id', () => {
    expect(sameSource({ kind: 'motif', motifId: 'a' }, { kind: 'motif', motifId: 'a' })).toBe(true);
    expect(sameSource({ kind: 'motif', motifId: 'a' }, { kind: 'asset', assetId: 'a' })).toBe(false);
  });
});

describe('resizeInstance', () => {
  const limit = { min: 8, max: 1200 };
  const box = { width: 200, height: 100 };

  it('changes one side when the ratio is free', () => {
    expect(resizeInstance(box, 'width', 300, false, limit)).toEqual({ width: 300, height: 100 });
  });

  it('keeps the aspect ratio when locked', () => {
    expect(resizeInstance(box, 'width', 300, true, limit)).toEqual({ width: 300, height: 150 });
    expect(resizeInstance(box, 'height', 50, true, limit)).toEqual({ width: 100, height: 50 });
  });

  it('clamps both sides to the limit while keeping the ratio', () => {
    expect(resizeInstance(box, 'width', 9, true, limit)).toEqual({ width: 16, height: 8 });
    expect(resizeInstance(box, 'height', 5000, true, limit)).toEqual({ width: 1200, height: 600 });
  });
});
