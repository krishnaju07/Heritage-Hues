/* Crafted image headers for upload tests (no real pixel data needed: decoding is injected). */
const u32be = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const u16be = (n) => [(n >>> 8) & 255, n & 255];
const u16le = (n) => [n & 255, (n >>> 8) & 255];
const u24le = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255];
const u32le = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
const text = (s) => [...s].map((c) => c.charCodeAt(0));

const chunk = (type, data) => [...u32be(data.length), ...text(type), ...data, 0, 0, 0, 0];

/** PNG: signature, IHDR (colour type 6 = RGBA by default), optional extra chunks, IDAT, IEND. */
export function pngBytes(width, height, { colorType = 6, chunks = [] } = {}) {
  const ihdr = [...u32be(width), ...u32be(height), 8, colorType, 0, 0, 0];
  return new Uint8Array([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...chunk('IHDR', ihdr),
    ...chunks.flatMap(([type, data]) => chunk(type, data)),
    ...chunk('IDAT', [0, 0, 0]),
    ...chunk('IEND', []),
  ]);
}

/** JPEG: SOI, APP0, optional EXIF APP1 with a fake GPS payload, SOFn, EOI. */
export function jpegBytes(width, height, { sof = 0xc0, exif = true, fill = false } = {}) {
  const app0 = [0xff, 0xe0, ...u16be(16), ...text('JFIF'), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];
  const payload = text('Exif\0\0GPS 12.9716N 77.5946E');
  const app1 = exif ? [0xff, 0xe1, ...u16be(payload.length + 2), ...payload] : [];
  const sofSegment = [
    0xff,
    ...(fill ? [0xff, 0xff] : []),
    sof,
    ...u16be(17),
    8,
    ...u16be(height),
    ...u16be(width),
    3,
    1,
    0x22,
    0,
    2,
    0x11,
    1,
    3,
    0x11,
    1,
  ];
  return new Uint8Array([0xff, 0xd8, ...app0, ...app1, ...sofSegment, 0xff, 0xd9]);
}

const riff = (fourcc, body) => {
  const data = [...text(fourcc), ...u32le(body.length), ...body];
  return new Uint8Array([...text('RIFF'), ...u32le(data.length + 4), ...text('WEBP'), ...data]);
};

/** Lossy WebP (VP8): frame tag, start code, 14-bit sizes. */
export function webpLossyBytes(width, height) {
  return riff('VP8 ', [
    0x30,
    0x01,
    0x00,
    0x9d,
    0x01,
    0x2a,
    ...u16le(width),
    ...u16le(height),
    0,
    0,
    0,
    0,
  ]);
}

/** Lossless WebP (VP8L): signature 0x2f and packed (w-1, h-1, alpha). */
export function webpLosslessBytes(width, height, { alpha = true } = {}) {
  const bits = ((width - 1) | ((height - 1) << 14) | ((alpha ? 1 : 0) << 28)) >>> 0;
  return riff('VP8L', [0x2f, ...u32le(bits), 0, 0, 0, 0, 0]);
}

/** Extended WebP (VP8X): flags (0x10 = alpha) and 24-bit canvas sizes minus one. */
export function webpExtendedBytes(width, height, { alpha = false } = {}) {
  return riff('VP8X', [alpha ? 0x10 : 0, 0, 0, 0, ...u24le(width - 1), ...u24le(height - 1), 0, 0]);
}

export const gifBytes = () =>
  new Uint8Array(text('GIF89a\u0001\u0000\u0001\u0000\u0000\u0000\u0000'));

export const utf8 = (s) => new TextEncoder().encode(s);
