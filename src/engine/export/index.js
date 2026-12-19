/*
 * engine/export — image exports, collection presentations and print-ready
 * PDFs (ARCHITECTURE §8.8). Pure canvas 2D, no React.
 */
export { exportImage } from './exportImage.js';
export { exportPresentation, resolveLookMeta } from './presentation.js';
export { exportFrame, planFrameExport, planFrameSignature, validateFrameRequest, FRAME_TIERS } from './frame.js';
export {
  normalizeSignature,
  paintSignatureLine,
  drawSignatureMark,
  measureSignature,
  chooseSignatureInk,
  ensureSignatureFont,
  signatureFont,
  SIGNATURE_TEXT_LIMIT,
  SIGNATURE_FONT_FACE,
} from './signature.js';
export { canvasToBlob, downloadBlob, blobToBytes, safeFileName } from './blob.js';
export { trimToContent, findContentBounds } from './trim.js';
export { encodePdf, PDF_LIMITS } from './pdf.js';
export { createProgress } from './progress.js';
export { trimToContentSteps } from './trim.js';
export { buildPdf, pageGeometry, MM_TO_PT, CROP_MARK } from './pdfWriter.js';
export { validateExportRequest, assertExportSize, IMAGE_TARGETS, BORDER_LENGTH, MOTIF_PIXELS } from './validate.js';
export { SHEET_SIZE, LOOK_LAYOUT } from './lookSheet.js';
