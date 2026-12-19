/*
 * Minimal PDF 1.4 writer (pure, no dependency). One page per JPEG image,
 * sized in millimetres with optional bleed and crop marks, a TrimBox and a
 * BleedBox for print shops, and an exact cross-reference table.
 */

export const MM_TO_PT = 72 / 25.4;
/** Crop marks: start this far outside the bleed and run this long (mm). */
export const CROP_MARK = Object.freeze({ offsetMm: 2, lengthMm: 5, marginMm: 1, lineWidthPt: 0.25 });

const encoder = new TextEncoder();

/** PDF number: at most 3 decimals, never exponent notation. */
export function pdfNumber(value) {
  const n = Math.round(value * 1000) / 1000;
  if (!Number.isFinite(n)) throw new RangeError('PDF numbers must be finite');
  return Object.is(n, -0) ? '0' : String(n.toFixed(3)).replace(/\.?0+$/, '');
}

/** PDF text string: printable ASCII as a literal, anything else as UTF-16BE hex with a BOM. */
export function pdfString(text) {
  const value = String(text ?? '');
  if (/^[\x20-\x7e]*$/.test(value)) return `(${value.replace(/[\\()]/g, (c) => `\\${c}`)})`;
  let hex = 'FEFF';
  for (let i = 0; i < value.length; i += 1) hex += value.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
  return `<${hex}>`;
}

/** D:YYYYMMDDHHmmSSZ */
export function pdfDate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `D:${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}${pad(date.getUTCHours())}${pad(
    date.getUTCMinutes(),
  )}${pad(date.getUTCSeconds())}Z`;
}

/**
 * Page geometry in points.
 * @param {{ widthMm: number, heightMm: number, bleedMm?: number, cropMarks?: boolean }} page
 */
export function pageGeometry({ widthMm, heightMm, bleedMm = 0, cropMarks = false }) {
  const trimW = widthMm * MM_TO_PT;
  const trimH = heightMm * MM_TO_PT;
  const bleed = bleedMm * MM_TO_PT;
  const slug = cropMarks ? (CROP_MARK.offsetMm + CROP_MARK.lengthMm + CROP_MARK.marginMm) * MM_TO_PT : 0;
  const margin = bleed + slug;
  return {
    mediaBox: [0, 0, trimW + margin * 2, trimH + margin * 2],
    trimBox: [margin, margin, margin + trimW, margin + trimH],
    bleedBox: [margin - bleed, margin - bleed, margin + trimW + bleed, margin + trimH + bleed],
    bleed,
  };
}

/** Eight short marks aligned with the trim edges, outside the bleed. */
export function cropMarkOperators(geometry) {
  const [tx0, ty0, tx1, ty1] = geometry.trimBox;
  const start = geometry.bleed + CROP_MARK.offsetMm * MM_TO_PT;
  const end = start + CROP_MARK.lengthMm * MM_TO_PT;
  const n = pdfNumber;
  const lines = [];
  for (const x of [tx0, tx1]) {
    lines.push([x, ty0 - start, x, ty0 - end], [x, ty1 + start, x, ty1 + end]);
  }
  for (const y of [ty0, ty1]) {
    lines.push([tx0 - start, y, tx0 - end, y], [tx1 + start, y, tx1 + end, y]);
  }
  const strokes = lines.map(([x1, y1, x2, y2]) => `${n(x1)} ${n(y1)} m ${n(x2)} ${n(y2)} l S`);
  return ['q', `${n(CROP_MARK.lineWidthPt)} w`, '1 1 1 1 K', ...strokes, 'Q'].join('\n');
}

function boxString(box) {
  return `[${box.map(pdfNumber).join(' ')}]`;
}

/** Byte builder that tracks offsets as chunks are appended. */
function createWriter() {
  const chunks = [];
  let length = 0;
  return {
    get length() {
      return length;
    },
    text(value) {
      const bytes = encoder.encode(value);
      chunks.push(bytes);
      length += bytes.length;
    },
    bytes(value) {
      chunks.push(value);
      length += value.length;
    },
    toUint8Array() {
      const out = new Uint8Array(length);
      let offset = 0;
      for (const chunk of chunks) {
        out.set(chunk, offset);
        offset += chunk.length;
      }
      return out;
    },
  };
}

/**
 * Assemble a PDF from already-encoded JPEG pages.
 * @param {Array<{ jpeg: Uint8Array, pixelWidth: number, pixelHeight: number, widthMm: number, heightMm: number,
 *   bleedMm?: number, cropMarks?: boolean }>} pages
 * @param {{ title?: string, author?: string, producer?: string, date?: Date }} [info]
 * @returns {Uint8Array}
 */
export function buildPdf(pages, { title = '', author = '', producer = 'HUES Atelier', date = new Date() } = {}) {
  if (!Array.isArray(pages) || pages.length === 0) throw new RangeError('buildPdf needs at least one page');
  const w = createWriter();
  const offsets = [0];
  const begin = (id) => {
    offsets[id] = w.length;
    w.text(`${id} 0 obj\n`);
  };
  const end = () => w.text('endobj\n');
  const pageIds = pages.map((_, i) => 4 + i * 3);

  w.text('%PDF-1.4\n');
  w.bytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // binary marker comment
  begin(1);
  w.text('<< /Type /Catalog /Pages 2 0 R >>\n');
  end();
  begin(2);
  w.text(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\n`);
  end();
  begin(3);
  w.text(
    `<< /Title ${pdfString(title)} /Author ${pdfString(author)} /Producer ${pdfString(producer)} /CreationDate ${pdfString(
      pdfDate(date),
    )} >>\n`,
  );
  end();

  pages.forEach((page, index) => {
    const pageId = pageIds[index];
    const geometry = pageGeometry(page);
    const [bx0, by0, bx1, by1] = geometry.bleedBox;
    const n = pdfNumber;
    let content = `q\n${n(bx1 - bx0)} 0 0 ${n(by1 - by0)} ${n(bx0)} ${n(by0)} cm\n/Im1 Do\nQ`;
    if (page.cropMarks) content += `\n${cropMarkOperators(geometry)}`;
    const contentBytes = encoder.encode(content);

    begin(pageId);
    w.text(
      `<< /Type /Page /Parent 2 0 R /MediaBox ${boxString(geometry.mediaBox)} /TrimBox ${boxString(
        geometry.trimBox,
      )} /BleedBox ${boxString(geometry.bleedBox)} /Resources << /XObject << /Im1 ${pageId + 2} 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ${
        pageId + 1
      } 0 R >>\n`,
    );
    end();
    begin(pageId + 1);
    w.text(`<< /Length ${contentBytes.length} >>\nstream\n`);
    w.bytes(contentBytes);
    w.text('\nendstream\n');
    end();
    begin(pageId + 2);
    w.text(
      `<< /Type /XObject /Subtype /Image /Width ${page.pixelWidth} /Height ${page.pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
    );
    w.bytes(page.jpeg);
    w.text('\nendstream\n');
    end();
  });

  const size = offsets.length;
  const xref = w.length;
  w.text(`xref\n0 ${size}\n0000000000 65535 f \n`);
  for (let id = 1; id < size; id += 1) w.text(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  w.text(`trailer\n<< /Size ${size} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return w.toUint8Array();
}
