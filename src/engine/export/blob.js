/*
 * Encoding canvases to files and handing them to the browser.
 */
import { AppError } from '@/utils/errors.js';
import { sanitizeText } from '@/utils/text.js';

/**
 * Encode a canvas (HTMLCanvasElement or OffscreenCanvas).
 * @param {HTMLCanvasElement|OffscreenCanvas} canvas
 * @param {string} [type]  'image/png' | 'image/jpeg' | 'image/webp'
 * @param {number} [quality] 0…1 for lossy types
 * @returns {Promise<Blob>}
 */
export function canvasToBlob(canvas, type = 'image/png', quality) {
  if (!canvas) return Promise.reject(new AppError('export/encode-failed', 'The image could not be created.'));
  if (typeof canvas.convertToBlob === 'function') {
    return canvas.convertToBlob({ type, quality }).catch((error) => {
      throw new AppError('export/encode-failed', 'The image could not be created.', { cause: error });
    });
  }
  if (typeof canvas.toBlob !== 'function') {
    return Promise.reject(new AppError('export/encode-failed', 'This browser cannot save images.'));
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new AppError('export/encode-failed', 'The image was too large to save.'))),
      type,
      quality,
    );
  });
}

/** Bytes of a Blob (Blob.arrayBuffer, with a FileReader fallback). */
export async function blobToBytes(blob) {
  if (typeof blob?.arrayBuffer === 'function') return new Uint8Array(await blob.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Blob could not be read'));
    reader.readAsArrayBuffer(blob);
  });
}

// Characters that are unsafe in file names on common systems (control characters go via sanitizeText).
const UNSAFE_FILE_CHARS = /[\\/:*?"<>|]+/g;

/**
 * A file name safe for every OS: no path separators or reserved characters, trimmed, ≤ 120 chars,
 * keeping the extension.
 */
export function safeFileName(name, fallback = 'hues-design.png') {
  const clean = sanitizeText(String(name ?? ''), 240)
    .replace(UNSAFE_FILE_CHARS, '-')
    .replace(/^[.\s-]+|[\s.]+$/g, '')
    .slice(-120);
  return clean || fallback;
}

/** How long the object URL stays valid after the download starts (some browsers read it late). */
export const DOWNLOAD_REVOKE_MS = 60_000;

/**
 * Save a Blob through a temporary anchor with a download attribute.
 * @param {Blob} blob
 * @param {string} fileName
 */
export function downloadBlob(blob, fileName) {
  if (!(blob instanceof Blob)) throw new AppError('export/download-failed', 'There is no file to download.');
  if (typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') {
    throw new AppError('export/download-failed', 'Downloads are not available here.');
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeFileName(fileName);
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_REVOKE_MS);
  }
}
