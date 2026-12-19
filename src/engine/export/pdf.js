/*
 * encodePdf (ARCHITECTURE §8.8): print-ready PDF from canvases. Each canvas is
 * flattened onto white (JPEG has no alpha), encoded as a DCTDecode JPEG and
 * placed over the page's bleed box.
 */
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { AppError } from '@/utils/errors.js';
import { sanitizeText } from '@/utils/text.js';
import { blobToBytes, canvasToBlob } from './blob.js';
import { buildPdf } from './pdfWriter.js';

export const PDF_LIMITS = Object.freeze({ maxSideMm: 2000, maxBleedMm: 25, minQuality: 0.5, maxQuality: 1, maxPages: 200 });

const invalidPage = (message) => new AppError('pdf/invalid-page', message);

function validatePage(page, index) {
  const label = `Page ${index + 1}`;
  if (!page?.canvas || !(page.canvas.width > 0) || !(page.canvas.height > 0)) throw invalidPage(`${label} has no artwork.`);
  const { widthMm, heightMm } = page;
  const sideOk = (mm) => Number.isFinite(mm) && mm > 0 && mm <= PDF_LIMITS.maxSideMm;
  if (!sideOk(widthMm) || !sideOk(heightMm)) throw invalidPage(`${label} needs a size between 0 and ${PDF_LIMITS.maxSideMm} mm.`);
  const bleedMm = page.bleedMm ?? 0;
  if (!Number.isFinite(bleedMm) || bleedMm < 0 || bleedMm > PDF_LIMITS.maxBleedMm) {
    throw invalidPage(`${label} bleed must be between 0 and ${PDF_LIMITS.maxBleedMm} mm.`);
  }
  const quality = Number.isFinite(page.jpegQuality) ? page.jpegQuality : 0.92;
  return {
    canvas: page.canvas,
    widthMm,
    heightMm,
    bleedMm,
    cropMarks: page.cropMarks === true,
    jpegQuality: Math.min(PDF_LIMITS.maxQuality, Math.max(PDF_LIMITS.minQuality, quality)),
  };
}

/** Composite onto white so transparent areas print as paper, not black. */
function flattenOnWhite(canvas) {
  const flat = newCanvas(canvas.width, canvas.height);
  const ctx = context2d(flat);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, flat.width, flat.height);
  ctx.drawImage(canvas, 0, 0);
  return flat;
}

/**
 * @param {Array<{ canvas: object, widthMm: number, heightMm: number, bleedMm?: number, cropMarks?: boolean, jpegQuality?: number }>} pages
 *   the canvas covers the trim size plus bleed on every side
 * @param {{ title?: string, author?: string }} [info]
 * @returns {Promise<Blob>} application/pdf
 */
export async function encodePdf(pages, { title = '', author = '' } = {}) {
  if (!Array.isArray(pages) || pages.length === 0) throw invalidPage('There are no pages to save.');
  if (pages.length > PDF_LIMITS.maxPages) throw invalidPage(`A PDF can hold at most ${PDF_LIMITS.maxPages} pages.`);
  const checked = pages.map(validatePage);
  const encoded = [];
  for (const page of checked) {
    const blob = await canvasToBlob(flattenOnWhite(page.canvas), 'image/jpeg', page.jpegQuality);
    const jpeg = await blobToBytes(blob);
    if (jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) {
      throw new AppError('pdf/encode-failed', 'The page artwork could not be encoded.');
    }
    encoded.push({ ...page, jpeg, pixelWidth: page.canvas.width, pixelHeight: page.canvas.height });
  }
  const bytes = buildPdf(encoded, { title: sanitizeText(title, 200), author: sanitizeText(author, 200) });
  return new Blob([bytes], { type: 'application/pdf' });
}
