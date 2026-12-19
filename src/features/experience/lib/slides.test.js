import { describe, expect, it } from 'vitest';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';
import { buildSlides, describeSlide, slideNumber } from './slides.js';

describe('buildSlides', () => {
  const slides = buildSlides(SAMPLE_COLLECTION);

  it('alternates Print Archive swatches and looks', () => {
    expect(slides).toHaveLength(20);
    expect(slides.slice(0, 4).map((s) => s.id)).toEqual(['archive-01', 'look-01', 'archive-02', 'look-02']);
    slides.forEach((slide, i) => expect(slide.kind).toBe(i % 2 === 0 ? 'archive' : 'look'));
  });

  it('captions each slide in one line', () => {
    const byId = Object.fromEntries(slides.map((s) => [s.id, s.caption]));
    expect(byId['archive-06']).toBe('Pattern 06 · Multicolour Star Tile');
    expect(byId['look-04']).toBe('Look 04 — Crimson Lattice Maxi');
  });

  it('gives every slide an image with size and alt text', () => {
    for (const { image } of slides) {
      expect(image.src).toBeTruthy();
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
      expect(image.alt.length).toBeGreaterThan(20);
    }
  });

  it('keeps the leftovers of a longer list and drops entries without an image', () => {
    const [a, b] = SAMPLE_COLLECTION.archive;
    const look = SAMPLE_COLLECTION.looks[0];
    const broken = { ...SAMPLE_COLLECTION.looks[1], images: {} };
    const ids = buildSlides({ archive: [a, b], looks: [look, broken] }).map((s) => s.id);
    expect(ids).toEqual(['archive-01', 'look-01', 'archive-02']);
    expect(buildSlides(null)).toEqual([]);
  });

  it('describes a slide for the live region', () => {
    expect(describeSlide(slides, 2)).toBe('Slide 3 of 20: Pattern 02 · Purple Ogee Damask');
    expect(describeSlide(slides, 99)).toBe('');
    expect(slideNumber(2)).toBe('03');
  });
});
