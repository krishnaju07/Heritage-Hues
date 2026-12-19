/*
 * Slides of the visitor slideshow (docs/EXPERIENCE.md §1.1): Print Archive swatches and
 * lookbook looks, alternating, each with a one-line caption. Pure data mapping, no React.
 */

/**
 * @typedef {object} Slide
 * @property {string} id                 'archive-06' | 'look-04'
 * @property {'archive'|'look'} kind
 * @property {string} label              'Pattern 06' | 'Look 04'
 * @property {string} title              'Multicolour Star Tile' | 'Crimson Lattice Maxi'
 * @property {string} caption            'Pattern 06 · Multicolour Star Tile' | 'Look 04 — Crimson Lattice Maxi'
 * @property {{ src: string, width: number, height: number, alt: string }} image
 */

const hasImage = (image) =>
  Boolean(image && typeof image.src === 'string' && image.width > 0 && image.height > 0);

/** @param {{ number: string, caption: string, name: string, image: object }} pattern  ArchivePattern */
export function archiveSlide(pattern) {
  return {
    id: `archive-${pattern.number}`,
    kind: 'archive',
    label: pattern.caption,
    title: pattern.name,
    caption: `${pattern.caption} · ${pattern.name}`,
    image: pattern.image,
  };
}

/** @param {{ number: string, title: string, images: { hero: object } }} look  SampleLook */
export function lookSlide(look) {
  const label = `Look ${look.number}`;
  return {
    id: `look-${look.number}`,
    kind: 'look',
    label,
    title: look.title,
    caption: `${label} — ${look.title}`,
    image: look.images?.hero,
  };
}

/**
 * Archive swatch, look, archive swatch, look … in collection order. When one list is longer,
 * its remaining entries follow at the end. Entries without a usable image are left out.
 *
 * @param {{ archive?: object[], looks?: object[] }} collection  SampleCollection
 * @returns {Slide[]}
 */
export function buildSlides(collection) {
  const archive = (collection?.archive ?? []).map(archiveSlide);
  const looks = (collection?.looks ?? []).map(lookSlide);
  const slides = [];
  for (let i = 0; i < Math.max(archive.length, looks.length); i += 1) {
    if (archive[i]) slides.push(archive[i]);
    if (looks[i]) slides.push(looks[i]);
  }
  return slides.filter((slide) => hasImage(slide.image));
}

/** Two-digit position for the counter: "03". */
export const slideNumber = (index) => String(index + 1).padStart(2, '0');

/** "Slide 3 of 20: Pattern 02 · Purple Ogee Damask", for the live region and the dots. */
export function describeSlide(slides, index) {
  const slide = slides[index];
  return slide ? `Slide ${index + 1} of ${slides.length}: ${slide.caption}` : '';
}
