import { describe, expect, it } from 'vitest';
import {
  DRAFT_MAX_SIDE,
  PREVIEW_MAX_SIDE,
  SCALE_STEP,
  ladderScale,
  loupeScale,
  motifPixelSize,
  nextPreviewScale,
  previewScale,
} from './renderScale.js';

const isRung = (scale) => {
  const rung = Math.log(scale) / Math.log(SCALE_STEP);
  return Math.abs(rung - Math.round(rung)) < 1e-3;
};

describe('ladderScale', () => {
  it('rounds up to a power of 1.5', () => {
    expect(ladderScale(0.46, 10)).toBe(0.666667);
    expect(ladderScale(0.67, 10)).toBe(1);
    expect(ladderScale(1, 10)).toBe(1);
    expect(ladderScale(1.01, 10)).toBe(1.5);
  });
  it('reads its own rounded rungs back as themselves', () => {
    for (const scale of [0.197531, 0.296296, 0.444444, 0.666667, 1, 1.5]) expect(ladderScale(scale, 10)).toBe(scale);
  });
  it('never exceeds the largest rung under the cap', () => {
    expect(ladderScale(5, 1.6)).toBe(1.5);
    expect(ladderScale(5, 1.5)).toBe(1.5);
  });
});

describe('previewScale', () => {
  it('uses the ladder so small zoom changes reuse the render', () => {
    expect(previewScale({ zoom: 0.46, dpr: 1 })).toBe(0.666667);
    expect(previewScale({ zoom: 0.55, dpr: 1 })).toBe(0.666667);
    expect(previewScale({ zoom: 0.65, dpr: 1 })).toBe(0.666667);
    expect(previewScale({ zoom: 0.7, dpr: 1 })).toBe(1);
    expect(previewScale({ zoom: 0.5, dpr: 2 })).toBe(1);
  });
  it('caps the long side at 2400 px idle and 1400 px draft', () => {
    expect(previewScale({ zoom: 4, dpr: 2 }) * 1500).toBeLessThanOrEqual(PREVIEW_MAX_SIDE);
    expect(previewScale({ zoom: 4, dpr: 2, draft: true }) * 1500).toBeLessThanOrEqual(DRAFT_MAX_SIDE);
  });
  it('draft renders sit one rung below the idle scale', () => {
    expect(previewScale({ zoom: 0.46, dpr: 1, draft: true })).toBe(0.444444);
    expect(previewScale({ zoom: 0.8, dpr: 2, draft: true })).toBeLessThan(previewScale({ zoom: 0.8, dpr: 2 }));
  });
  it('only ever returns ladder scales', () => {
    for (let zoom = 0.05; zoom < 8; zoom *= 1.13) {
      for (const dpr of [1, 1.5, 2, 3]) {
        expect(isRung(previewScale({ zoom, dpr }))).toBe(true);
        expect(isRung(previewScale({ zoom, dpr, draft: true }))).toBe(true);
      }
    }
  });
});

describe('nextPreviewScale', () => {
  it('steps one rung up', () => {
    expect(nextPreviewScale(0.444444)).toBe(0.666667);
    expect(nextPreviewScale(0.666667)).toBe(1);
    expect(nextPreviewScale(1)).toBe(1.5);
  });
  it('stops at the sharpest idle scale', () => {
    expect(nextPreviewScale(1.5)).toBeNull();
    expect(nextPreviewScale(0)).toBeNull();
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
  it('is 2.5× the screen scale on the same ladder, with a memory cap', () => {
    expect(loupeScale(0.5, 1)).toBe(1.5);
    expect(loupeScale(4, 2)).toBe(2.25);
    expect(loupeScale(0.05, 1)).toBe(0.666667);
  });
  it('shares rungs with the base render', () => {
    expect(isRung(loupeScale(0.37, 2))).toBe(true);
  });
});
