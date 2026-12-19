import { describe, expect, it } from 'vitest';
import { getMotif, MOTIFS } from '@/assets/motifs';
import { createResolvers, getSourceAspect, resolveSource, sourceKey } from './resolve.js';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

const ASSETS = {
  ast_raster0001: { id: 'ast_raster0001', kind: 'raster', dataUrl: PNG, width: 300, height: 150 },
  ast_remote0001: { id: 'ast_remote0001', kind: 'raster', dataUrl: 'https://evil.example/x.png', width: 1, height: 1 },
  ast_svgdata001: { id: 'ast_svgdata001', kind: 'raster', dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=', width: 1, height: 1 },
  ast_vector0001: { id: 'ast_vector0001', kind: 'vector', svg: '<svg viewBox="0 0 4 8"/>', width: 40, height: 80 },
  ast_vectorbad1: { id: 'ast_vectorbad1', kind: 'vector', svg: 'not markup', width: 1, height: 1 },
};
const resolvers = createResolvers({ getAsset: (id) => ASSETS[id] });

describe('createResolvers', () => {
  it('uses the built-in library for motifs by default', () => {
    const first = MOTIFS[0];
    expect(resolvers.getMotif(first.id)).toBe(getMotif(first.id));
    expect(resolvers.getMotif('no-such-motif')).toBeNull();
    expect(resolvers.getMotif(42)).toBeNull();
  });

  it('accepts an injected motif lookup and tolerates a missing asset lookup', () => {
    const custom = createResolvers({ getMotif: () => ({ size: [1, 1], shapes: [] }) });
    expect(custom.getMotif('x')).toEqual({ size: [1, 1], shapes: [] });
    expect(custom.getAsset('ast_raster0001')).toBeNull();
  });
});

describe('resolveSource', () => {
  it('resolves library motifs', () => {
    const id = MOTIFS[0].id;
    expect(resolveSource({ kind: 'motif', motifId: id }, resolvers)).toEqual({ kind: 'motif', motif: getMotif(id) });
    expect(resolveSource({ kind: 'motif', motifId: 'missing' }, resolvers)).toBeNull();
  });

  it('only accepts raster assets whose data URL passes isSafeImageDataUrl', () => {
    expect(resolveSource({ kind: 'asset', assetId: 'ast_raster0001' }, resolvers)?.kind).toBe('raster');
    expect(resolveSource({ kind: 'asset', assetId: 'ast_remote0001' }, resolvers)).toBeNull();
    expect(resolveSource({ kind: 'asset', assetId: 'ast_svgdata001' }, resolvers)).toBeNull();
  });

  it('accepts vector assets with SVG markup only', () => {
    expect(resolveSource({ kind: 'asset', assetId: 'ast_vector0001' }, resolvers)?.kind).toBe('vector');
    expect(resolveSource({ kind: 'asset', assetId: 'ast_vectorbad1' }, resolvers)).toBeNull();
  });

  it('returns null for unknown kinds and bad input', () => {
    expect(resolveSource({ kind: 'url', href: 'x' }, resolvers)).toBeNull();
    expect(resolveSource(null, resolvers)).toBeNull();
    expect(resolveSource({ kind: 'asset', assetId: 'ast_missing001' }, resolvers)).toBeNull();
  });
});

describe('getSourceAspect', () => {
  it('reads motif viewBox and asset dimensions; 1 when unknown', () => {
    const motif = MOTIFS[0];
    expect(getSourceAspect({ kind: 'motif', motifId: motif.id }, resolvers)).toBeCloseTo(motif.size[0] / motif.size[1]);
    expect(getSourceAspect({ kind: 'asset', assetId: 'ast_raster0001' }, resolvers)).toBe(2);
    expect(getSourceAspect({ kind: 'asset', assetId: 'ast_vector0001' }, resolvers)).toBe(0.5);
    expect(getSourceAspect({ kind: 'motif', motifId: 'missing' }, resolvers)).toBe(1);
  });
});

describe('sourceKey', () => {
  it('is stable across colour syntax and ignores invalid colours', () => {
    const source = { kind: 'motif', motifId: 'ajrakh-rosette' };
    const a = sourceKey(source, { primary: '#FF0000', ink: 'rgb(0,0,0)' });
    const b = sourceKey(source, { ink: '#000', primary: 'red', accent: 'nonsense' });
    expect(a).toBe(b);
    expect(a).toBe('m:ajrakh-rosette|pff0000,i000000');
    expect(sourceKey({ kind: 'asset', assetId: 'ast_x' }, null)).toBe('a:ast_x|');
    expect(sourceKey(null)).toBe('none|');
  });

  it('distinguishes colourways and includes explicit hex maps', () => {
    const source = { kind: 'asset', assetId: 'ast_vector0001' };
    expect(sourceKey(source, { primary: '#111' })).not.toBe(sourceKey(source, { primary: '#222' }));
    expect(sourceKey(source, { '#ff0000': '#00ff00' })).toBe('a:ast_vector0001|ff0000>00ff00');
  });
});
