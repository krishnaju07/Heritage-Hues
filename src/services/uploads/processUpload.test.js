import { describe, expect, it, vi } from 'vitest';
import { CAPS } from '@/constants';
import { declaredType, displayNameFor, processUpload } from './processUpload.js';
import { gifBytes, jpegBytes, pngBytes, utf8, webpLosslessBytes } from './__fixtures__/bytes.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const file = (bytes, name, type) => new File([bytes], name, { type });
const raster = (width = 120, height = 80) => ({
  decode: vi.fn(async () => ({ width, height, close: vi.fn() })),
  encode: vi.fn((_img, _size, { type }) =>
    type === 'image/png' ? 'data:image/png;base64,iVBORw0KGgo=' : 'data:image/webp;base64,UklGRg==',
  ),
});
const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10"><path d="M0 0h20v10z" fill="#6B1E2E" onclick="x()"/></svg>';

describe('declaredType / displayNameFor', () => {
  it('maps MIME aliases and falls back to the extension only when no type is given', () => {
    expect(declaredType({ type: 'image/JPG', name: 'a' })).toBe('image/jpeg');
    expect(declaredType({ type: '', name: 'lotus.SVG' })).toBe('image/svg+xml');
    expect(declaredType({ type: 'image/gif', name: 'x.png' })).toBeNull();
    expect(declaredType({ type: '', name: 'x.exe' })).toBeNull();
    expect(declaredType({ type: 'image/svg+xml; charset=utf-8' })).toBe('image/svg+xml');
  });

  it('sanitises display names', () => {
    expect(displayNameFor('C:\\Users\\me\\Lotus_vine.final.png')).toBe('Lotus vine.final');
    expect(displayNameFor('../../\u0000evil\u202eгpng.svg')).toBe('evilгpng');
    expect(displayNameFor('x'.repeat(300) + '.png')).toHaveLength(60);
    expect(displayNameFor('.png')).toBe('Untitled upload');
    expect(displayNameFor(undefined)).toBe('Untitled upload');
  });
});

describe('processUpload: rasters', () => {
  it('PNG with alpha → raster Asset stored as PNG', async () => {
    const seams = raster(120, 80);
    const asset = await processUpload(
      file(pngBytes(120, 80), 'Kalamkari_peacock.png', 'image/png'),
      seams,
    );
    expect(asset).toMatchObject({
      kind: 'raster',
      mime: 'image/png',
      name: 'Kalamkari peacock',
      width: 120,
      height: 80,
    });
    expect(asset.id).toMatch(/^ast_/);
    expect(asset.dataUrl).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(asset).not.toHaveProperty('svg');
    expect(seams.encode.mock.calls[0][2].type).toBe('image/png');
  });

  it('JPEG → re-encoded as WebP and downscaled to the stored cap', async () => {
    const seams = raster(4000, 3000);
    const asset = await processUpload(
      file(jpegBytes(4000, 3000), 'photo.jpg', 'image/jpeg'),
      seams,
    );
    expect(asset).toMatchObject({
      mime: 'image/jpeg',
      width: CAPS.storedRasterMaxSide,
      height: 1800,
    });
    expect(asset.dataUrl.startsWith('data:image/webp;base64,')).toBe(true);
  });

  it('a renamed raster is accepted under its real type', async () => {
    const asset = await processUpload(
      file(webpLosslessBytes(30, 30), 'tile.png', 'image/png'),
      raster(30, 30),
    );
    expect(asset.mime).toBe('image/webp');
  });

  it('refuses pixel bombs before decoding', async () => {
    const seams = raster();
    await expect(
      processUpload(file(pngBytes(30_000, 30_000), 'bomb.png', 'image/png'), seams),
    ).rejects.toMatchObject({
      code: 'upload/too-many-pixels',
    });
    expect(seams.decode).not.toHaveBeenCalled();
  });

  it('refuses oversized and empty files without reading them', async () => {
    const arrayBuffer = vi.fn();
    const big = {
      size: CAPS.uploadBytes + 1,
      type: 'image/png',
      name: 'big.png',
      slice: () => null,
      arrayBuffer,
    };
    await expect(processUpload(big)).rejects.toMatchObject({ code: 'upload/too-large' });
    expect(arrayBuffer).not.toHaveBeenCalled();
    await expect(
      processUpload(file(new Uint8Array(0), 'e.png', 'image/png')),
    ).rejects.toMatchObject({ code: 'upload/empty' });
  });

  it('refuses a file that lies about its size', async () => {
    const liar = {
      size: 10,
      type: 'image/png',
      name: 'x.png',
      slice: () => null,
      arrayBuffer: async () => new ArrayBuffer(CAPS.uploadBytes + 1),
    };
    await expect(processUpload(liar)).rejects.toMatchObject({ code: 'upload/too-large' });
  });

  it('refuses unsupported, unrecognised and disguised files', async () => {
    await expect(processUpload(file(gifBytes(), 'a.gif', 'image/gif'))).rejects.toMatchObject({
      code: 'upload/unsupported-type',
    });
    await expect(processUpload(file(gifBytes(), 'a.png', 'image/png'))).rejects.toMatchObject({
      code: 'upload/unrecognised',
    });
    await expect(processUpload(file(utf8(SVG), 'a.png', 'image/png'))).rejects.toMatchObject({
      code: 'upload/type-mismatch',
    });
    await expect(
      processUpload(file(pngBytes(4, 4), 'a.svg', 'image/svg+xml')),
    ).rejects.toMatchObject({ code: 'upload/type-mismatch' });
    await expect(
      processUpload(file(utf8('<html><script>alert(1)</script></html>'), 'a.svg', 'image/svg+xml')),
    ).rejects.toMatchObject({
      code: 'upload/unrecognised',
    });
    await expect(processUpload(null)).rejects.toMatchObject({ code: 'upload/invalid' });
    await expect(processUpload('file.png')).rejects.toMatchObject({ code: 'upload/invalid' });
  });

  it('turns decoder failures into a friendly AppError', async () => {
    const decode = async () => {
      throw new Error('internal decoder detail');
    };
    const error = await processUpload(file(pngBytes(10, 10), 'a.png', 'image/png'), {
      decode,
    }).catch((e) => e);
    expect(error.code).toBe('upload/decode-failed');
    expect(error.userMessage).not.toContain('internal');
  });
});

describe('processUpload: vectors', () => {
  it('sanitises SVG and extracts colours', async () => {
    const asset = await processUpload(file(utf8(SVG), 'Vine border.svg', 'image/svg+xml'));
    expect(asset).toMatchObject({
      kind: 'vector',
      mime: 'image/svg+xml',
      name: 'Vine border',
      width: 20,
      height: 10,
      colors: ['#6b1e2e'],
    });
    expect(asset.svg).not.toContain('onclick');
    expect(asset).not.toHaveProperty('dataUrl');
  });

  it('accepts an SVG with no declared type but an .svg name, and a UTF-8 BOM', async () => {
    const asset = await processUpload(file(utf8(`\uFEFF${SVG}`), 'motif.svg', ''));
    expect(asset.kind).toBe('vector');
  });

  it('rejects non-UTF-8 and hostile SVG files', async () => {
    const latin1 = new Uint8Array([
      ...utf8('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><title>'),
      0xe9,
      ...utf8('</title></svg>'),
    ]);
    await expect(processUpload(file(latin1, 'a.svg', 'image/svg+xml'))).rejects.toMatchObject({
      code: 'upload/svg-invalid',
    });
    const xxe = `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]>${SVG}`;
    await expect(processUpload(file(utf8(xxe), 'a.svg', 'image/svg+xml'))).rejects.toMatchObject({
      code: 'upload/svg-unsafe',
    });
  });
});
