import { describe, expect, it } from 'vitest';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';
import { PRINT_PRESETS, getPrintPreset } from '@/assets/prints';
import {
  buildFrameChooserUrl,
  buildFrameStudioUrl,
  cleanPrintId,
  readExperienceParams,
} from './experienceUrls.js';
import { chosenPrintSwatch, hintSwatch } from './printSwatch.js';

describe('experience URLs', () => {
  it('reads the step and a known print', () => {
    expect(readExperienceParams(new URLSearchParams('step=frames&print=archive-04'))).toEqual({
      frames: true,
      printId: 'archive-04',
    });
    expect(readExperienceParams(new URLSearchParams('step=other&print=<script>'))).toEqual({
      frames: false,
      printId: null,
    });
    expect(readExperienceParams(undefined)).toEqual({ frames: false, printId: null });
  });

  it('accepts only print ids the library knows', () => {
    expect(cleanPrintId('archive-10')).toBe('archive-10');
    expect(cleanPrintId('archive-11')).toBeNull();
    expect(cleanPrintId(42)).toBeNull();
  });

  it('builds the frame studio URL', () => {
    expect(buildFrameStudioUrl('frame-magnet')).toBe('/studio/new?garment=frame-magnet');
    expect(buildFrameStudioUrl('frame-magnet', { printId: 'archive-02' })).toBe(
      '/studio/new?garment=frame-magnet&print=archive-02',
    );
    expect(buildFrameStudioUrl('kurta')).toBe('/studio/new');
    expect(buildFrameStudioUrl('frame-magnet', { printId: '../x' })).toBe('/studio/new?garment=frame-magnet');
  });

  it('builds the frame chooser URL for the lookbook', () => {
    expect(buildFrameChooserUrl()).toBe('/?step=frames');
    expect(buildFrameChooserUrl({ printId: 'archive-06' })).toBe('/?step=frames&print=archive-06');
    expect(buildFrameChooserUrl({ printId: 'nope' })).toBe('/?step=frames');
  });
});

describe('print swatches', () => {
  const sources = { archive: SAMPLE_COLLECTION.archive, getPreset: getPrintPreset };

  it('shows an archive print with its swatch photo', () => {
    const swatch = chosenPrintSwatch('archive-04', sources);
    expect(swatch.label).toBe('Print Archive 04 · Magenta Star Rosette');
    expect(swatch.image).toBe(SAMPLE_COLLECTION.archive[3].image);
  });

  it('shows another print by its base colour, and nothing for no print', () => {
    const other = PRINT_PRESETS.find((p) => p.family !== 'archive');
    const swatch = chosenPrintSwatch(other.id, sources);
    expect(swatch).toEqual({ label: other.name, image: null, color: other.color });
    expect(chosenPrintSwatch(null, sources)).toBeNull();
  });

  it('cycles archive swatches as hints', () => {
    expect(hintSwatch(SAMPLE_COLLECTION.archive, 11).label).toBe(SAMPLE_COLLECTION.archive[1].name);
    expect(hintSwatch([], 0)).toBeNull();
  });
});
