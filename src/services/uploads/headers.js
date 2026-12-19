/*
 * Magic-byte sniffing and header parsing for uploads. Dimensions are read
 * from the file header BEFORE anything is decoded, so decompression bombs are
 * refused without allocating their pixels. Pure functions over Uint8Array.
 */
import { AppError } from '@/utils';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const ascii = (bytes, start, end) => String.fromCharCode(...bytes.subarray(start, end));
const u16be = (b, i) => (b[i] << 8) | b[i + 1];
const u32be = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const u24le = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);

const corrupt = (format) =>
  new AppError('upload/corrupt', `This ${format} file looks damaged and could not be read.`);

/** True when the bytes start like an SVG document (XML prolog, comment, doctype or <svg>). */
function looksLikeSvg(bytes) {
  const head = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 4096));
  const text = head.replace(/^\uFEFF/, '').trimStart();
  if (!text.startsWith('<')) return false;
  if (!/^<(\?xml|!--|!doctype\s+svg|svg[\s>/])/i.test(text)) return false;
  return /<svg[\s>/]/.test(text);
}

/**
 * Identify an upload by its first bytes.
 * @param {Uint8Array} bytes
 * @returns {'image/png'|'image/jpeg'|'image/webp'|'image/svg+xml'|null}
 */
export function sniffImageType(bytes) {
  // ArrayBuffer.isView rather than instanceof: typed arrays may come from another realm (workers, jsdom).
  if (!ArrayBuffer.isView(bytes) || bytes.BYTES_PER_ELEMENT !== 1 || bytes.length < 4) return null;
  if (bytes.length >= 8 && PNG_SIGNATURE.every((v, i) => bytes[i] === v)) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP')
    return 'image/webp';
  if (looksLikeSvg(bytes)) return 'image/svg+xml';
  return null;
}

/** True when a PNG carries a tRNS chunk before its first IDAT (palette / key-colour transparency). */
function pngHasTransparencyChunk(bytes) {
  let offset = 8;
  for (let guard = 0; guard < 1000 && offset + 8 <= bytes.length; guard += 1) {
    const length = u32be(bytes, offset);
    const type = ascii(bytes, offset + 4, offset + 8);
    if (type === 'tRNS') return true;
    if (type === 'IDAT' || type === 'IEND') return false;
    offset += 12 + length;
  }
  return false;
}

/**
 * PNG IHDR: width, height and whether the image can carry alpha.
 * @param {Uint8Array} bytes
 * @returns {{ width: number, height: number, hasAlpha: boolean }}
 */
export function readPngHeader(bytes) {
  if (bytes.length < 33 || u32be(bytes, 8) !== 13 || ascii(bytes, 12, 16) !== 'IHDR')
    throw corrupt('PNG');
  const width = u32be(bytes, 16);
  const height = u32be(bytes, 20);
  const colorType = bytes[25];
  if (!width || !height || ![0, 2, 3, 4, 6].includes(colorType)) throw corrupt('PNG');
  return {
    width,
    height,
    hasAlpha: colorType === 4 || colorType === 6 || pngHasTransparencyChunk(bytes),
  };
}

/** Start-of-frame markers the browser decoders support: baseline, extended, progressive. */
const SUPPORTED_SOF = new Set([0xc0, 0xc1, 0xc2]);
const OTHER_SOF = new Set([0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

/**
 * JPEG: walk the marker segments to the first SOF0/1/2.
 * @param {Uint8Array} bytes
 * @returns {{ width: number, height: number, hasAlpha: false }}
 */
export function readJpegHeader(bytes) {
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) throw corrupt('JPEG');
    let marker = bytes[offset + 1];
    while (marker === 0xff && offset + 2 < bytes.length) {
      offset += 1;
      marker = bytes[offset + 1];
    }
    offset += 2;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    if (marker === 0xd9 || marker === 0xda || offset + 2 > bytes.length) break;
    const length = u16be(bytes, offset);
    if (length < 2) throw corrupt('JPEG');
    if (SUPPORTED_SOF.has(marker)) {
      if (offset + 7 > bytes.length) throw corrupt('JPEG');
      const height = u16be(bytes, offset + 3);
      const width = u16be(bytes, offset + 5);
      if (!width || !height) throw corrupt('JPEG');
      return { width, height, hasAlpha: false };
    }
    if (OTHER_SOF.has(marker)) {
      throw new AppError(
        'upload/unsupported-jpeg',
        'This kind of JPEG is not supported. Save it as a standard JPG or PNG and try again.',
      );
    }
    offset += length;
  }
  throw corrupt('JPEG');
}

/**
 * WebP: lossy (VP8), lossless (VP8L) and extended (VP8X) headers.
 * @param {Uint8Array} bytes
 * @returns {{ width: number, height: number, hasAlpha: boolean }}
 */
export function readWebpHeader(bytes) {
  if (bytes.length < 30) throw corrupt('WebP');
  const chunk = ascii(bytes, 12, 16);
  if (chunk === 'VP8 ') {
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) throw corrupt('WebP');
    const width = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
    const height = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
    if (!width || !height) throw corrupt('WebP');
    return { width, height, hasAlpha: false };
  }
  if (chunk === 'VP8L') {
    if (bytes[20] !== 0x2f) throw corrupt('WebP');
    const bits = (bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24)) >>> 0;
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >>> 14) & 0x3fff) + 1,
      hasAlpha: ((bits >>> 28) & 1) === 1,
    };
  }
  if (chunk === 'VP8X') {
    return {
      width: u24le(bytes, 24) + 1,
      height: u24le(bytes, 27) + 1,
      hasAlpha: (bytes[20] & 0x10) !== 0,
    };
  }
  throw corrupt('WebP');
}

/**
 * Header info for a sniffed raster type.
 * @param {Uint8Array} bytes
 * @param {'image/png'|'image/jpeg'|'image/webp'} mime
 */
export function readRasterHeader(bytes, mime) {
  if (mime === 'image/png') return readPngHeader(bytes);
  if (mime === 'image/jpeg') return readJpegHeader(bytes);
  if (mime === 'image/webp') return readWebpHeader(bytes);
  throw new AppError(
    'upload/unsupported-type',
    'Only PNG, JPG, WebP and SVG files can be uploaded.',
  );
}
