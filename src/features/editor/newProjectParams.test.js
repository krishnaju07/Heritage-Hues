import { describe, expect, it } from 'vitest';
import { CAPS } from '@/constants';
import { parseNewProjectParams } from './newProjectParams.js';

const context = {
  garmentIds: ['kurta', 'saree', 'maxi-dress'],
  lookNumbers: ['01', '02', '10'],
  extraIds: ['archive-09-saree'],
  fallbackGarmentId: 'kurta',
};
const parse = (query, ctx = context) => parseNewProjectParams(new URLSearchParams(query), ctx);

describe('parseNewProjectParams', () => {
  it('creates a garment intent from ?garment', () => {
    expect(parse('garment=saree')).toEqual({
      ok: true,
      intent: { kind: 'garment', garmentId: 'saree', collectionId: null, name: '' },
    });
  });

  it('accepts garment ids in any case', () => {
    expect(parse('garment=Maxi-Dress').intent.garmentId).toBe('maxi-dress');
  });

  it('falls back to the default garment when none is given', () => {
    expect(parse('').intent).toMatchObject({ kind: 'garment', garmentId: 'kurta' });
  });

  it('rejects an unknown garment with a friendly message that echoes a sanitised value', () => {
    const result = parse('garment=%3Cscript%3Ealert(1)%3C%2Fscript%3E');
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('new/unknown-garment');
    expect(result.error.message.length).toBeLessThan(200);
  });

  it('fails when the fallback garment does not exist either', () => {
    expect(parse('', { ...context, fallbackGarmentId: undefined }).ok).toBe(false);
  });

  it('sanitises and caps the name', () => {
    const long = 'a'.repeat(CAPS.projectNameLength + 40);
    expect(parse(`garment=kurta&name=${long}`).intent.name).toHaveLength(CAPS.projectNameLength);
    expect(parse('garment=kurta&name=%20Indigo%0A%0A%20study%07').intent.name).toBe('Indigo study');
  });

  it('keeps a valid collection id and rejects a malformed one', () => {
    expect(parse('garment=kurta&collection=col_abc123def456').intent.collectionId).toBe(
      'col_abc123def456',
    );
    const bad = parse('garment=kurta&collection=../../etc');
    expect(bad.ok).toBe(false);
    expect(bad.error.code).toBe('new/bad-collection');
  });

  it('prefers remix over garment and normalises the look number', () => {
    expect(parse('remix=2&garment=saree')).toEqual({
      ok: true,
      intent: { kind: 'remix', lookNumber: '02', collectionId: null, name: '' },
    });
  });

  it('rejects looks that are not offered for remixing', () => {
    expect(parse('remix=05').error.code).toBe('new/unknown-look');
    expect(parse('remix=look').error.code).toBe('new/unknown-look');
    expect(parse('remix=0').error.code).toBe('new/unknown-look');
    expect(parse('remix=1.5').error.code).toBe('new/unknown-look');
    expect(parse('remix=42').error.code).toBe('new/unknown-look');
  });

  it('accepts look numbers with or without padding', () => {
    expect(parse('remix=10').intent.lookNumber).toBe('10');
    expect(parse('remix=%2001%20').intent.lookNumber).toBe('01');
  });

  it('opens a known studio extra and rejects unknown ones', () => {
    expect(parse('extra=Archive-09-Saree').intent).toEqual({
      kind: 'extra',
      extraId: 'archive-09-saree',
      collectionId: null,
      name: '',
    });
    expect(parse('extra=nope').error.code).toBe('new/unknown-extra');
    expect(parse('extra=..%2F').error.code).toBe('new/unknown-extra');
  });

  it('keeps a sanitised name and a collection for remixes and extras', () => {
    expect(parse('remix=01&name=My%20%07cape&collection=col_abc123def456').intent).toEqual({
      kind: 'remix',
      lookNumber: '01',
      collectionId: 'col_abc123def456',
      name: 'My cape',
    });
    expect(parse('extra=archive-09-saree&name=Festive%20saree').intent.name).toBe('Festive saree');
    expect(parse('remix=01&collection=..%2F').error.code).toBe('new/bad-collection');
  });

  it('ignores blank values', () => {
    expect(parse('garment=&remix=%20&name=').intent).toMatchObject({
      kind: 'garment',
      garmentId: 'kurta',
      name: '',
    });
  });

  describe('keepsake dressing (look and print)', () => {
    const frames = { ...context, garmentIds: [...context.garmentIds, 'frame-bookmark'], printPresetIds: ['archive-02'] };
    it('keeps a valid look and print for a frame', () => {
      expect(parse('garment=frame-bookmark&look=1&print=ARCHIVE-02', frames).intent).toEqual({
        kind: 'garment',
        garmentId: 'frame-bookmark',
        collectionId: null,
        name: '',
        lookNumber: '01',
        printPresetId: 'archive-02',
      });
    });
    it('reads the look number in any form and ignores unknown looks or prints', () => {
      expect(parse('garment=frame-bookmark&look=10', frames).intent.lookNumber).toBe('10');
      const intent = parse('garment=frame-bookmark&look=77&print=%3Cb%3E', frames).intent;
      expect(intent).not.toHaveProperty('lookNumber');
      expect(intent).not.toHaveProperty('printPresetId');
    });
  });
});
