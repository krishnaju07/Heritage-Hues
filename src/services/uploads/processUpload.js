/*
 * processUpload(file) → Asset (ARCHITECTURE §10.2). The only way user files
 * enter the app. Accepts PNG, JPEG, WebP and SVG by declared type AND magic
 * bytes, enforces size and pixel limits before decoding, re-encodes rasters,
 * sanitises vectors and validates the resulting Asset.
 */
import { CAPS, UPLOAD_TYPES } from '@/constants';
import { validateAsset, NAME_LENGTH } from '@/model';
import { AppError, createId, sanitizeText } from '@/utils';
import { sniffImageType } from './headers.js';
import { processRaster } from './raster.js';
import { sanitizeSvg } from './svgSanitizer.js';

const MIME_ALIASES = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
};
const EXTENSION_TYPES = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};
const MAX_MB = Math.round(CAPS.uploadBytes / (1024 * 1024));

const unsupported = () =>
  new AppError('upload/unsupported-type', 'Only PNG, JPG, WebP and SVG files can be uploaded.');

const extensionOf = (name) =>
  typeof name === 'string' ? (/\.([a-z0-9]{1,5})$/i.exec(name)?.[1] ?? '').toLowerCase() : '';

/** Declared type from the File's MIME, or from its extension when the browser gives none. */
export function declaredType(file) {
  const raw = typeof file?.type === 'string' ? file.type.toLowerCase().split(';')[0].trim() : '';
  const mime = MIME_ALIASES[raw] ?? raw;
  if (mime) return Object.hasOwn(UPLOAD_TYPES, mime) ? mime : null;
  const ext = extensionOf(file?.name);
  return Object.hasOwn(EXTENSION_TYPES, ext) ? EXTENSION_TYPES[ext] : null;
}

// Bidirectional overrides can make "gnp.exe" read as "exe.png": never part of a display name.
const BIDI_CONTROLS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

/** "Lotus_vine.final.svg" → "Lotus vine.final" (sanitised, bidi controls removed, ≤ 60 chars). */
export function displayNameFor(fileName) {
  const base =
    typeof fileName === 'string'
      ? fileName.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]{1,5}$/i, '')
      : '';
  return (
    sanitizeText(base.replace(BIDI_CONTROLS, '').replace(/_+/g, ' '), NAME_LENGTH) ||
    'Untitled upload'
  );
}

async function readBytes(file) {
  try {
    if (typeof file.arrayBuffer === 'function') return new Uint8Array(await file.arrayBuffer());
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(new Uint8Array(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(file);
    });
  } catch (cause) {
    throw new AppError(
      'upload/read-failed',
      'This file could not be read. Try choosing it again.',
      { cause },
    );
  }
}

function decodeText(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, '');
  } catch (cause) {
    throw new AppError(
      'upload/svg-invalid',
      'This SVG is not saved as UTF-8 text and could not be read.',
      { cause },
    );
  }
}

/**
 * Turn a user file into a validated Asset.
 * @param {File|Blob} file
 * @param {{ decode?: Function, encode?: Function }} [options] raster decoder / encoder seams (tests)
 * @returns {Promise<object>} Asset
 * @throws {AppError} 'upload/…' with a message that can be shown as is
 */
export async function processUpload(file, { decode, encode } = {}) {
  if (!file || typeof file.size !== 'number' || typeof file.slice !== 'function') {
    throw new AppError('upload/invalid', 'That is not a file that can be uploaded.');
  }
  if (file.size === 0) throw new AppError('upload/empty', 'This file is empty.');
  if (file.size > CAPS.uploadBytes)
    throw new AppError('upload/too-large', `This file is larger than ${MAX_MB} MB.`);
  const declared = declaredType(file);
  if (!declared) throw unsupported();

  const bytes = await readBytes(file);
  if (bytes.length === 0) throw new AppError('upload/empty', 'This file is empty.');
  if (bytes.length > CAPS.uploadBytes)
    throw new AppError('upload/too-large', `This file is larger than ${MAX_MB} MB.`);
  const sniffed = sniffImageType(bytes);
  if (!sniffed)
    throw new AppError('upload/unrecognised', 'This file is not a PNG, JPG, WebP or SVG image.');
  // A renamed raster (JPEG saved as .png) is fine; raster ↔ SVG disguises are not.
  if (UPLOAD_TYPES[sniffed] !== UPLOAD_TYPES[declared]) {
    throw new AppError('upload/type-mismatch', 'The contents of this file do not match its type.');
  }

  const base = {
    id: createId('ast'),
    name: displayNameFor(file.name),
    mime: sniffed,
    createdAt: new Date().toISOString(),
  };
  let asset;
  if (sniffed === 'image/svg+xml') {
    const { svg, width, height, colors } = sanitizeSvg(decodeText(bytes));
    asset = { ...base, kind: 'vector', svg, colors, width, height };
  } else {
    const { dataUrl, width, height } = await processRaster(bytes, sniffed, { decode, encode });
    asset = { ...base, kind: 'raster', dataUrl, width, height };
  }
  const checked = validateAsset(asset);
  if (!checked.ok)
    throw new AppError('upload/rejected', 'This file could not be used. Try exporting it again.');
  return checked.asset;
}
