import { describe, expect, it } from 'vitest';
import { applyFont, fitText, fontString, measureLine, wrapText } from './text.js';

/** Monospace stand-in: every glyph is 0.5 em wide; letterSpacing is honoured like Chrome. */
function fakeContext({ nativeTracking = true } = {}) {
  const ctx = {
    font: '10px serif',
    measureText(text) {
      const px = Number(/([\d.]+)px/.exec(this.font)[1]);
      const spacing = nativeTracking ? Number.parseFloat(this.letterSpacing ?? '0') || 0 : 0;
      const glyphs = [...text].length;
      return { width: glyphs * px * 0.5 + glyphs * spacing };
    },
  };
  if (nativeTracking) ctx.letterSpacing = '0px';
  return ctx;
}

const serif = { font: 'serif', weight: 500, tracking: 0, lineHeight: 1.2 };

describe('fontString', () => {
  it('builds the canvas font shorthand with the keepsake families', () => {
    expect(fontString({ font: 'serif', weight: 600, italic: true }, 20)).toMatch(/^italic 600 20\.00px "Playfair Display Variable"/);
    expect(fontString({ font: 'sans', weight: 400 }, 12)).toMatch(/^400 12\.00px "Inter Variable"/);
  });
});

describe('measureLine', () => {
  it('excludes the trailing tracking after the last glyph', () => {
    const ctx = fakeContext();
    const font = applyFont(ctx, { ...serif, tracking: 0.1 }, 10);
    expect(font).toEqual({ tracking: 1, manual: false });
    // 4 glyphs × 5 px + 4 × 1 px native spacing − 1 trailing
    expect(measureLine(ctx, 'LOOK', font)).toBe(23);
  });

  it('adds tracking by hand when the canvas has no letterSpacing', () => {
    const ctx = fakeContext({ nativeTracking: false });
    const font = applyFont(ctx, { ...serif, tracking: 0.1 }, 10);
    expect(font.manual).toBe(true);
    expect(measureLine(ctx, 'LOOK', font)).toBe(23);
  });
});

describe('wrapText', () => {
  const ctx = fakeContext();
  const font = applyFont(ctx, serif, 10); // 5 px per glyph

  it('wraps on spaces within the width', () => {
    expect(wrapText(ctx, 'The Pink Cape', 45, 3, font)).toEqual({ lines: ['The Pink', 'Cape'], overflow: false, cut: false });
  });

  it('ellipsises the last line when the text needs more lines', () => {
    const { lines, overflow } = wrapText(ctx, 'one two three four five', 40, 2, font);
    expect(overflow).toBe(true);
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith('…')).toBe(true);
    for (const line of lines) expect(measureLine(ctx, line, font)).toBeLessThanOrEqual(40);
  });

  it('drops a trailing separator before the ellipsis', () => {
    const { lines } = wrapText(ctx, 'Wool · Silk · Leather · Linen', 60, 1, font);
    expect(lines[0]).toBe('Wool…');
  });

  it('cuts a single word that is wider than the line', () => {
    const { lines, cut } = wrapText(ctx, 'Kalamkariwallah', 40, 1, font);
    expect(cut).toBe(true);
    expect(lines[0].endsWith('…')).toBe(true);
    expect(measureLine(ctx, lines[0], font)).toBeLessThanOrEqual(40);
  });

  it('keeps " · " separators with the word before them', () => {
    const { lines } = wrapText(ctx, 'Ajrakh silk · Tailored linen', 70, 3, font);
    expect(lines).toEqual(['Ajrakh silk ·', 'Tailored linen']);
    expect(lines.some((line) => line.startsWith('·'))).toBe(false);
  });
});

describe('fitText', () => {
  it('shrinks a long title before wrapping it', () => {
    const ctx = fakeContext();
    const local = { x: 0, y: 0, width: 100, height: 40 };
    const fitted = fitText(ctx, 'Indigo Morning Rose', serif, 12, local, 1);
    expect(fitted.size).toBeLessThan(12);
    expect(fitted.size).toBeGreaterThanOrEqual(12 * 0.62);
    expect(fitted.lines).toHaveLength(1);
  });

  it('shrinks further rather than cut a long word', () => {
    const ctx = fakeContext();
    // "Monochrome" is 10 glyphs: 60 px at 12 px; the box is 40 px wide.
    const fitted = fitText(ctx, 'Plum Monochrome', serif, 12, { x: 0, y: 0, width: 40, height: 100 }, 3);
    expect(fitted.lines).toEqual(['Plum', 'Monochrome']);
    expect(fitted.size).toBeLessThanOrEqual(8);
    expect(fitted.size).toBeGreaterThanOrEqual(12 * 0.45);
  });

  it('keeps the size when the text already fits', () => {
    const ctx = fakeContext();
    const fitted = fitText(ctx, 'Rose', serif, 12, { x: 0, y: 0, width: 200, height: 40 }, 1);
    expect(fitted).toMatchObject({ size: 12, lines: ['Rose'] });
  });
});
