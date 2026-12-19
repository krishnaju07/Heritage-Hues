import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMockCanvas, installMockCanvas } from '@/engine/garment/mockCanvas.fixture.js';
import { encodePdf } from './pdf.js';
import { buildPdf, CROP_MARK, MM_TO_PT, pageGeometry, pdfNumber, pdfString } from './pdfWriter.js';

const decoder = new TextDecoder('latin1');
const fakeJpeg = (n = 32) => Uint8Array.from({ length: n }, (_, i) => (i === 0 ? 0xff : i === 1 ? 0xd8 : i % 251));

const page = (overrides = {}) => ({
  jpeg: fakeJpeg(),
  pixelWidth: 300,
  pixelHeight: 200,
  widthMm: 105,
  heightMm: 148,
  bleedMm: 0,
  cropMarks: false,
  ...overrides,
});

/** Parse the cross-reference table: object id → byte offset. */
function parseXref(text) {
  const start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(text)[1]);
  expect(text.slice(start, start + 4)).toBe('xref');
  const lines = text.slice(start).split('\n');
  const [, count] = lines[1].split(' ').map(Number);
  const offsets = {};
  for (let id = 0; id < count; id += 1) {
    const entry = lines[2 + id];
    expect(entry).toMatch(/^\d{10} \d{5} [nf] $/);
    if (id > 0) offsets[id] = Number(entry.slice(0, 10));
  }
  return { count, offsets, start };
}

describe('pdfWriter helpers', () => {
  it('formats numbers without exponents and escapes strings', () => {
    expect(pdfNumber(12.5)).toBe('12.5');
    expect(pdfNumber(10)).toBe('10');
    expect(pdfNumber(0)).toBe('0');
    expect(pdfNumber(1 / 3)).toBe('0.333');
    expect(pdfString('A (b) \\ c')).toBe('(A \\(b\\) \\\\ c)');
    expect(pdfString('Kalamkārī')).toMatch(/^<FEFF[0-9A-F]+>$/);
  });

  it('derives MediaBox, TrimBox and BleedBox from millimetres', () => {
    const plain = pageGeometry({ widthMm: 105, heightMm: 148 });
    expect(plain.mediaBox[2]).toBeCloseTo(105 * MM_TO_PT, 6);
    expect(plain.mediaBox[3]).toBeCloseTo(148 * MM_TO_PT, 6);
    const bled = pageGeometry({ widthMm: 105, heightMm: 148, bleedMm: 3 });
    expect(bled.mediaBox[2]).toBeCloseTo(111 * MM_TO_PT, 6);
    expect(bled.bleedBox[0]).toBeCloseTo(0, 6);
    expect(bled.trimBox[0]).toBeCloseTo(3 * MM_TO_PT, 6);
    const marked = pageGeometry({ widthMm: 105, heightMm: 148, bleedMm: 3, cropMarks: true });
    const slug = CROP_MARK.offsetMm + CROP_MARK.lengthMm + CROP_MARK.marginMm;
    expect(marked.mediaBox[2]).toBeCloseTo((105 + 6 + slug * 2) * MM_TO_PT, 6);
    expect(marked.trimBox[2] - marked.trimBox[0]).toBeCloseTo(105 * MM_TO_PT, 6);
  });
});

describe('buildPdf', () => {
  it('writes a header, every object at its xref offset, and a trailer', () => {
    const bytes = buildPdf([page(), page({ widthMm: 210, heightMm: 297, bleedMm: 3, cropMarks: true })], {
      title: 'Where Ajrakh Meets Kalamkari',
      author: 'Rupa V',
      date: new Date(Date.UTC(2026, 11, 19, 10, 0, 0)),
    });
    const text = decoder.decode(bytes);
    expect(text.startsWith('%PDF-1.4\n%')).toBe(true);
    expect([...bytes.slice(10, 14)].every((b) => b > 127)).toBe(true);

    const { count, offsets } = parseXref(text);
    expect(count).toBe(1 + 3 + 2 * 3);
    for (let id = 1; id < count; id += 1) {
      expect(text.slice(offsets[id], offsets[id] + `${id} 0 obj`.length)).toBe(`${id} 0 obj`);
    }
    expect(text).toMatch(/trailer\n<< \/Size 10 \/Root 1 0 R \/Info 3 0 R >>/);
    expect(text).toContain('/Kids [4 0 R 7 0 R] /Count 2');
    expect(text).toContain('/Title (Where Ajrakh Meets Kalamkari) /Author (Rupa V)');
    expect(text).toContain('/CreationDate (D:20261219100000Z)');
  });

  it('declares page boxes in points and embeds the JPEG with an exact length', () => {
    const jpeg = fakeJpeg(57);
    const text = decoder.decode(buildPdf([page({ jpeg, bleedMm: 3 })]));
    const media = /\/MediaBox \[([^\]]+)\]/.exec(text)[1].split(' ').map(Number);
    expect(media[2]).toBeCloseTo(111 * MM_TO_PT, 2);
    expect(media[3]).toBeCloseTo(154 * MM_TO_PT, 2);
    expect(text).toContain('/Filter /DCTDecode /Length 57');
    expect(text).toContain('/Width 300 /Height 200');
    const streamStart = text.indexOf('stream\n', text.indexOf('/Subtype /Image')) + 'stream\n'.length;
    expect(text.slice(streamStart + 57, streamStart + 57 + '\nendstream'.length)).toBe('\nendstream');
  });

  it('draws eight crop marks only when asked', () => {
    const marked = decoder.decode(buildPdf([page({ bleedMm: 3, cropMarks: true })]));
    const plain = decoder.decode(buildPdf([page({ bleedMm: 3 })]));
    expect(marked.match(/ l S/g)).toHaveLength(8);
    expect(plain.match(/ l S/g)).toBeNull();
    const length = Number(/4 0 obj[\s\S]*?\/Contents 5 0 R[\s\S]*?5 0 obj\n<< \/Length (\d+) >>/.exec(marked)[1]);
    const contentStart = marked.indexOf('stream\n', marked.indexOf('5 0 obj')) + 7;
    expect(marked.slice(contentStart + length, contentStart + length + 10)).toBe('\nendstream');
  });

  it('refuses an empty page list', () => {
    expect(() => buildPdf([])).toThrow(RangeError);
  });
});

describe('encodePdf', () => {
  let mock;
  beforeEach(() => {
    mock = installMockCanvas();
  });
  afterEach(() => mock.restore());

  it('flattens each canvas on white, embeds it as JPEG and returns a PDF blob', async () => {
    const canvas = createMockCanvas(200, 120);
    const blob = await encodePdf([{ canvas, widthMm: 152.4, heightMm: 101.6, bleedMm: 3, cropMarks: true }], { title: 'Postcard' });
    expect(blob.type).toBe('application/pdf');
    const text = decoder.decode(new Uint8Array(await blob.arrayBuffer()));
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Width 200 /Height 120');
    const flat = mock.canvases[0].getContext();
    expect(flat.calls.find((c) => c.name === 'fillRect')).toBeTruthy();
    expect(flat.calls.find((c) => c.name === 'drawImage').args[0]).toBe(canvas);
  });

  it('validates page sizes, bleed and artwork', async () => {
    const canvas = createMockCanvas(10, 10);
    await expect(encodePdf([])).rejects.toMatchObject({ code: 'pdf/invalid-page' });
    await expect(encodePdf([{ canvas, widthMm: 0, heightMm: 10 }])).rejects.toMatchObject({ code: 'pdf/invalid-page' });
    await expect(encodePdf([{ canvas, widthMm: 10, heightMm: 10, bleedMm: 40 }])).rejects.toMatchObject({ code: 'pdf/invalid-page' });
    await expect(encodePdf([{ canvas: null, widthMm: 10, heightMm: 10 }])).rejects.toMatchObject({ code: 'pdf/invalid-page' });
  });
});
