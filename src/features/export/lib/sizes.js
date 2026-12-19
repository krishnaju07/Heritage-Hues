import { CAPS } from '@/constants';

const MM_PER_INCH = 25.4;

/** "2400 × 3000 px" with thin grouping that reads well in tabular numerals. */
export function formatPixelSize(width, height) {
  return `${Math.round(width)} × ${Math.round(height)} px`;
}

/** "11.5 MP" (one decimal below 10, whole numbers above). */
export function formatMegapixels(pixels) {
  const mp = pixels / 1_000_000;
  return `${mp < 10 ? mp.toFixed(1) : Math.round(mp)} MP`;
}

/** Readable physical size: whole or half inches as inches ("2 × 6 in"), otherwise millimetres ("148 × 210 mm"). */
export function formatPhysicalSize(widthMm, heightMm) {
  const inches = [widthMm / MM_PER_INCH, heightMm / MM_PER_INCH];
  const isNiceInch = inches.every((value) => Math.abs(value * 2 - Math.round(value * 2)) < 0.02);
  if (isNiceInch) {
    const label = inches.map((value) => String(Math.round(value * 2) / 2)).join(' × ');
    return `${label} in`;
  }
  return `${Math.round(widthMm)} × ${Math.round(heightMm)} mm`;
}

/** Human file size: "840 KB", "3.2 MB". */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Fit a width × height rectangle inside a square box, keeping its proportion
 * (format outlines, preview frames).
 * @returns {{ width: number, height: number }}
 */
export function fitInBox(width, height, box) {
  if (!(width > 0) || !(height > 0)) return { width: box, height: box };
  const ratio = Math.min(box / width, box / height);
  return { width: Math.round(width * ratio * 10) / 10, height: Math.round(height * ratio * 10) / 10 };
}

/**
 * Size guard for one output image. Returns null when the size is fine, otherwise
 * a message people can act on.
 * @param {{ width: number, height: number }} size
 * @param {number} [maxPixels]
 * @returns {{ code: 'export/too-large', message: string } | null}
 */
export function checkPixelBudget(size, maxPixels = CAPS.maxExportPixels) {
  const pixels = Math.round(size.width) * Math.round(size.height);
  if (pixels <= maxPixels) return null;
  return {
    code: 'export/too-large',
    message: `${formatMegapixels(pixels)} is more than the ${formatMegapixels(maxPixels)} limit. Choose a lower resolution or a smaller size.`,
  };
}

/** Images this large take a few seconds; the footer says so before people click. */
export const SLOW_EXPORT_PIXELS = 16_000_000;
