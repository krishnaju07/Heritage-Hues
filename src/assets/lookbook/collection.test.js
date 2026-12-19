import { describe, expect, it } from 'vitest';
import { SEASON_IDS } from '@/constants';
import { isValidId } from '@/utils';
import {
  SAMPLE_COLLECTION,
  SAMPLE_COLLECTION_ID,
  SAMPLE_COLLECTION_SLUG,
  SAMPLE_LOOK_NUMBERS,
  STUDIO_EXTRAS,
  getSampleLook,
  getStudioExtra,
  normalizeLookNumber,
} from './index.js';

const NUMBERS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'];
const KINDS = ['hero', 'portrait', 'detail', 'walk'];
const nonEmpty = (value) =>
  typeof value === 'string' && value.trim().length > 0 && value === value.trim();

describe('SAMPLE_COLLECTION', () => {
  it('carries the collection identity from the PDF', () => {
    expect(SAMPLE_COLLECTION).toMatchObject({
      id: 'col_where-ajrakh-meets-kalamkari',
      slug: 'where-ajrakh-meets-kalamkari',
      name: 'Where Ajrakh Meets Kalamkari',
      subtitle: 'Sacred Geometry & Hand-Drawn Lore',
      designer: 'Rupa V',
      series: 'Hues Collection 1',
    });
    expect(SAMPLE_COLLECTION_ID).toBe(SAMPLE_COLLECTION.id);
    expect(SAMPLE_COLLECTION_SLUG).toBe(SAMPLE_COLLECTION.slug);
    expect(isValidId(SAMPLE_COLLECTION.id)).toBe(true);
    expect(SAMPLE_COLLECTION.intro).toMatch(/^Two storied craft traditions converge/);
    expect(SAMPLE_COLLECTION.intro).toContain('earthy resist-printed depth');
    expect(SAMPLE_COLLECTION.closingParts).toEqual({
      title: 'Where dye settles into memory.',
      line: 'Old hands, living lines, and colour that stays, long after the movement slows.',
      signoff: 'Fin.',
    });
    expect(SAMPLE_COLLECTION.closing).toBe(
      'Where dye settles into memory. Old hands, living lines, and colour that stays, long after the movement slows.',
    );
  });

  it('has ten looks numbered 01–10 in order, with every field filled', () => {
    expect(SAMPLE_COLLECTION.looks.map((look) => look.number)).toEqual(NUMBERS);
    expect(SAMPLE_LOOK_NUMBERS).toEqual(NUMBERS);
    for (const look of SAMPLE_COLLECTION.looks) {
      expect(nonEmpty(look.title), look.number).toBe(true);
      expect(look.description.length, look.number).toBeGreaterThan(150);
      expect(nonEmpty(look.description)).toBe(true);
      expect(look.fabric.length).toBeGreaterThan(0);
      expect(look.details.length).toBeGreaterThan(2);
      [...look.fabric, ...look.details].forEach((entry) => {
        expect(nonEmpty(entry), `${look.number}: "${entry}"`).toBe(true);
        expect(entry).not.toMatch(/\s{2}|·/);
      });
      expect(SEASON_IDS).toContain(look.season);
      expect(Object.keys(look.images).sort()).toEqual([...KINDS].sort());
      expect(look.remix).toMatchObject({ garmentId: expect.any(String), name: expect.any(String) });
      expect(look.remix.design).toBeTypeOf('object');
    }
  });

  it('keeps the transcribed titles and seasons of the PDF', () => {
    const summary = SAMPLE_COLLECTION.looks.map((l) => `${l.number} ${l.title} ${l.season}`);
    expect(summary).toEqual([
      '01 The Pink Cape spring-summer',
      '02 Gilded Tailoring spring-summer',
      '03 Botanical Suiting autumn-winter',
      '04 Crimson Lattice Maxi spring-summer',
      '05 Plum Monochrome autumn-winter',
      '06 Sovereign Paisley festive',
      '07 Terracotta Bloom spring-summer',
      '08 Nocturne Drape autumn-winter',
      '09 Ochre Reverie spring-summer',
      '10 Mehfil Bloom festive',
    ]);
    expect(getSampleLook('01').fabric).toEqual([
      'Hand-block printed Ajrakh silk',
      'Tailored cotton-linen',
    ]);
    expect(getSampleLook('02').details).toContain('Gilded waist embellishment');
    expect(getSampleLook('04').details[0]).toBe('Hand-block Printed Ajrakh');
  });

  it('describes every image with real sizes and alt text', () => {
    for (const look of SAMPLE_COLLECTION.looks) {
      for (const kind of KINDS) {
        const image = look.images[kind];
        expect(image.src, `${look.number} ${kind}`).toMatch(/look-\d{2}-[a-z]+\.webp/);
        expect(Number.isInteger(image.width) && image.width > 300).toBe(true);
        expect(Number.isInteger(image.height) && image.height > 400).toBe(true);
        expect(image.alt.length).toBeGreaterThan(60);
      }
      // The hero is the tall plate; the portrait is landscape.
      expect(look.images.hero.height).toBeGreaterThan(look.images.hero.width);
      expect(look.images.portrait.width).toBeGreaterThan(look.images.portrait.height);
    }
  });

  it('lists the Print Archive 01–10 with presets, captions and swatches', () => {
    expect(SAMPLE_COLLECTION.archive.map((p) => p.number)).toEqual(NUMBERS);
    for (const pattern of SAMPLE_COLLECTION.archive) {
      expect(pattern.printPresetId).toBe(`archive-${pattern.number}`);
      expect(pattern.caption).toBe(`Pattern ${pattern.number}`);
      expect(nonEmpty(pattern.name)).toBe(true);
      expect(pattern.image.src).toMatch(new RegExp(`archive-${pattern.number}\\.webp`));
      expect(pattern.image.width).toBeGreaterThan(200);
      expect(pattern.image.height).toBeGreaterThan(200);
      expect(pattern.image.alt.length).toBeGreaterThan(60);
    }
  });

  it('is deeply frozen so shared sample data cannot be mutated', () => {
    const look = SAMPLE_COLLECTION.looks[0];
    expect(Object.isFrozen(SAMPLE_COLLECTION)).toBe(true);
    expect(Object.isFrozen(look.images.hero)).toBe(true);
    expect(Object.isFrozen(look.remix.design.regions)).toBe(true);
    expect(() => {
      look.title = 'Changed';
    }).toThrow(TypeError);
    // A clone is editable.
    const copy = structuredClone(look.remix.design);
    copy.palette.push('#000000');
    expect(copy.palette.length).toBe(look.remix.design.palette.length + 1);
  });
});

describe('getSampleLook / normalizeLookNumber', () => {
  it('accepts numbers and padded or unpadded strings', () => {
    expect(getSampleLook('07').title).toBe('Terracotta Bloom');
    expect(getSampleLook('7')).toBe(getSampleLook('07'));
    expect(getSampleLook(7)).toBe(getSampleLook('07'));
    expect(getSampleLook(' 10 ').title).toBe('Mehfil Bloom');
    expect(normalizeLookNumber(1)).toBe('01');
  });

  it('returns null for anything that is not a look', () => {
    const bad = [
      '11',
      '00',
      0,
      -1,
      1.5,
      '1.0',
      '1e1',
      '',
      '007',
      'look-01',
      '__proto__',
      'constructor',
      null,
      undefined,
      {},
      [],
      NaN,
      true,
    ];
    for (const value of bad) {
      expect(getSampleLook(value), String(value)).toBeNull();
      expect(normalizeLookNumber(value)).toBeNull();
    }
  });
});

describe('STUDIO_EXTRAS', () => {
  it('adds a saree from Print Archive 09 and a dupatta from Print Archive 10', () => {
    expect(STUDIO_EXTRAS.map((e) => [e.id, e.remix.garmentId, e.printPresetId])).toEqual([
      ['archive-09-saree', 'saree', 'archive-09'],
      ['archive-10-dupatta', 'dupatta', 'archive-10'],
    ]);
    for (const extra of STUDIO_EXTRAS) {
      expect(nonEmpty(extra.title) && nonEmpty(extra.description)).toBe(true);
      expect(extra.image.src).toMatch(new RegExp(`archive-${extra.archiveNumber}\\.webp`));
      expect(extra.remix.design.look.notes).toContain(`Print Archive ${extra.archiveNumber}`);
    }
    expect(getStudioExtra('archive-09-saree')).toBe(STUDIO_EXTRAS[0]);
    expect(getStudioExtra('nope')).toBeNull();
    expect(getStudioExtra(42)).toBeNull();
  });
});
