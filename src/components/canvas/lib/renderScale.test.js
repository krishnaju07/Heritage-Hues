import { describe, expect, it } from 'vitest';
import { DRAFT_MAX_SIDE, PREVIEW_MAX_SIDE, loupeScale, motifPixelSize, previewScale } from './renderScale.js';

describe('previewScale', () => {
  it('rounds up to a bucket so small zoom changes reuse the render', () => {
    expect(previewScale({ zoom: 0.46, dpr: 1 })).toBe(0.6);
    expect(previewScale({ zoom: 0.55, dpr: 1 })).toBe(0.6);
    expect(previewScale({ zoom: 0.65, dpr: 1 })).toBe(0.9);
  });
  it('caps the long side at 2400 px idle and 1400 px draft', () => {
    expect(previewScale({ zoom: 4, dpr: 2 }) * 1500).toBeLessThanOrEqual(PREVIEW_MAX_SIDE);
    expect(previewScale({ zoom: 4, dpr: 2, draft: true }) * 1500).toBeLessThanOrEqual(DRAFT_MAX_SIDE);
  });
  it('draft renders are lighter than idle ones', () => {
    expect(previewScale({ zoom: 0.8, dpr: 2, draft: true })).toBeLessThan(previewScale({ zoom: 0.8, dpr: 2 }));
  });
});

describe('motifPixelSize', () => {
  it('uses a power-of-two zoom bucket and device pixels', () => {
    expect(motifPixelSize({ width: 160, height: 80 }, 0.6, 1)).toBe(160);
    expect(motifPixelSize({ width: 160, height: 80 }, 0.6, 2)).toBe(320);
    expect(motifPixelSize({ width: 160, height: 80 }, 1.2, 1)).toBe(320);
  });
  it('clamps to 32…4096', () => {
    expect(motifPixelSize({ width: 8, height: 8 }, 0.25)).toBe(32);
    expect(motifPixelSize({ width: 1200, height: 1200 }, 8, 2)).toBe(4096);
  });
});

describe('loupeScale', () => {
  it('is 2.5× the screen scale with a memory cap', () => {
    expect(loupeScale(0.5, 1)).toBe(1.25);
    expect(loupeScale(4, 2)).toBe(2.4);
  });
});
