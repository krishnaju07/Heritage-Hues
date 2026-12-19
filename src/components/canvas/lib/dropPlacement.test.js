import { describe, expect, it } from 'vitest';
import { LIMITS } from '@/constants';
import { SOURCE_MIME, hasDroppableData, parseSourcePayload, placeDroppedSource } from './dropPlacement.js';

describe('parseSourcePayload', () => {
  it('accepts library motifs and uploaded assets', () => {
    expect(parseSourcePayload('{"kind":"motif","motifId":"kalamkari-lotus"}')).toEqual({ kind: 'motif', motifId: 'kalamkari-lotus' });
    expect(parseSourcePayload('{"kind":"asset","assetId":"ast_abc123def456"}')).toEqual({ kind: 'asset', assetId: 'ast_abc123def456' });
  });
  it('drops extra fields', () => {
    expect(parseSourcePayload('{"kind":"motif","motifId":"paisley-buta","evil":"<script>"}')).toEqual({ kind: 'motif', motifId: 'paisley-buta' });
  });
  it('rejects malformed payloads', () => {
    for (const raw of ['', 'not json', 'null', '[]', '{"kind":"motif"}', '{"kind":"motif","motifId":"../x"}', '{"kind":"asset","assetId":"javascript:alert(1)"}', '{"kind":"url","src":"x"}', 'x'.repeat(3000)]) {
      expect(parseSourcePayload(raw)).toBeNull();
    }
    expect(parseSourcePayload(undefined)).toBeNull();
  });
});

describe('hasDroppableData', () => {
  it('recognises our MIME type and files', () => {
    expect(hasDroppableData([SOURCE_MIME])).toBe(true);
    expect(hasDroppableData(['Files'])).toBe(true);
    expect(hasDroppableData(['text/plain'])).toBe(false);
    expect(hasDroppableData(undefined)).toBe(false);
  });
});

describe('placeDroppedSource', () => {
  it('centres a default-size motif at the drop point keeping the aspect', () => {
    const size = LIMITS.motifSize.default;
    expect(placeDroppedSource({ point: { x: 300, y: 400 }, aspect: 2 })).toEqual({ x: 300, y: 400, width: size, height: size / 2 });
    expect(placeDroppedSource({ point: { x: 300, y: 400 }, aspect: 0.5 })).toEqual({ x: 300, y: 400, width: size / 2, height: size });
  });
  it('keeps the centre on the artboard', () => {
    const p = placeDroppedSource({ point: { x: -50, y: 9999 }, aspect: 1 });
    expect(p.x).toBe(0);
    expect(p.y).toBe(1500);
  });
  it('falls back to square for bad aspects and respects the minimum size', () => {
    expect(placeDroppedSource({ point: { x: 0, y: 0 }, aspect: Number.NaN }).width).toBe(LIMITS.motifSize.default);
    expect(placeDroppedSource({ point: { x: 0, y: 0 }, aspect: 1000, size: 10 }).height).toBe(LIMITS.motifSize.min);
  });
});
