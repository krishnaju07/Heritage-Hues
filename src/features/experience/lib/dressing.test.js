import { describe, expect, it } from 'vitest';
import { SAMPLE_COLLECTION, getSampleLook } from '@/assets/lookbook';
import { PRINT_PRESETS, getPrintPreset } from '@/assets/prints';
import { describeDressing, hintSwatch } from './dressing.js';

const { archive } = SAMPLE_COLLECTION;
const sources = { archive, getLook: getSampleLook, getPreset: getPrintPreset };
const dress = (chosen) => describeDressing({ lookNumber: null, printId: null, ...chosen }, sources);

describe('describeDressing', () => {
  it('is nothing when nothing was chosen', () => {
    expect(dress({})).toBeNull();
  });

  it('names an archive print with the lookbook’s words and shows its swatch', () => {
    expect(dress({ printId: 'archive-04' })).toEqual({
      swatch: { image: archive[3].image, color: getPrintPreset('archive-04').color },
      line: 'With your print, Print Archive 04 · Magenta Star Rosette',
    });
  });

  it('shows another print by its base colour', () => {
    const other = PRINT_PRESETS.find((p) => p.family !== 'archive');
    expect(dress({ printId: other.id })).toEqual({
      swatch: { image: null, color: other.color },
      line: `With your print, ${other.name}`,
    });
  });

  it('shows a look by its archive print, or by its own fabric', () => {
    const lookWithPrint = SAMPLE_COLLECTION.looks.find((l) => l.remix.printPresetId);
    const pattern = archive.find((p) => p.printPresetId === lookWithPrint.remix.printPresetId);
    expect(dress({ lookNumber: lookWithPrint.number })).toEqual({
      swatch: { image: pattern.image, color: null },
      line: `With the print and colours of Look ${lookWithPrint.number} — ${lookWithPrint.title}`,
    });
    const lookWithout = SAMPLE_COLLECTION.looks.find((l) => !l.remix.printPresetId);
    expect(dress({ lookNumber: lookWithout.number }).swatch.image).toBe(lookWithout.images.detail);
  });

  it('a print wins the swatch over a look, as it does in the studio', () => {
    const both = dress({ lookNumber: '04', printId: 'archive-02' });
    expect(both.swatch.image).toBe(archive[1].image);
    expect(both.line).toBe(
      'With the colours of Look 04 — Crimson Lattice Maxi and Print Archive 02 · Purple Ogee Damask',
    );
  });
});

describe('hintSwatch', () => {
  it('cycles archive swatches', () => {
    expect(hintSwatch(archive, 11).image).toBe(archive[1].image);
    expect(hintSwatch([], 0)).toBeNull();
  });
});
