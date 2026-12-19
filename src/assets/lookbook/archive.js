/*
 * "The Print Archive" (PDF page 2): ten swatches captioned "Pattern 01" … "Pattern 10".
 * The PDF gives captions only; the names follow docs/ARCHITECTURE.md §7.2, where the library
 * recreates each swatch as the vector print preset `archive-XX`.
 */

/** @typedef {{ number: string, caption: string, name: string, alt: string }} ArchiveText */

/** @type {ArchiveText[]} */
export const ARCHIVE_TEXTS = [
  {
    number: '01',
    name: 'Coral Medallion Lattice',
    alt: 'Print Archive pattern 01: a coral ground with a lattice of pale carved medallions, diamonds and red bullseye dots with small gold accents.',
  },
  {
    number: '02',
    name: 'Purple Ogee Damask',
    alt: 'Print Archive pattern 02: a deep purple ground with a tonal ogee damask and rows of pink, turquoise and blue twin-paisley ornaments.',
  },
  {
    number: '03',
    name: 'Green Cypress Stripe',
    alt: 'Print Archive pattern 03: an olive-green ground with close rows of pale cypress-tree sprigs and small red dots between them.',
  },
  {
    number: '04',
    name: 'Magenta Star Rosette',
    alt: 'Print Archive pattern 04: a magenta ground with yellow and white star rosettes set on a diagonal grid with small gold ornaments.',
  },
  {
    number: '05',
    name: 'Black Radial Medallion',
    alt: 'Print Archive pattern 05: a black ground with one radial medallion, a yellow eight-point star ringed by blue scrolls, red flowers and white daisies.',
  },
  {
    number: '06',
    name: 'Multicolour Star Tile',
    alt: 'Print Archive pattern 06: a dense tile of blue and purple eight-point stars inside a red and gold cross-shaped lattice.',
  },
  {
    number: '07',
    name: 'Lime Peacock Cartouche',
    alt: 'Print Archive pattern 07: a lime ground with white dots and black ogee cartouches, each holding a pair of yellow and purple peacocks.',
  },
  {
    number: '08',
    name: 'Cream Paisley Stripe',
    alt: 'Print Archive pattern 08: a pale butter ground with fine vertical stripes and rows of orange, pink and green paisley drops.',
  },
  {
    number: '09',
    name: 'Purple Paisley Border Field',
    alt: 'Print Archive pattern 09: a textured purple field above a deep border of orange paisleys and green vines on violet.',
  },
  {
    number: '10',
    name: 'Yellow Dot Field with Paisley Border',
    alt: 'Print Archive pattern 10: a bright yellow field of small maroon drops above a border of orange paisleys in green foliage.',
  },
].map((entry) => ({ ...entry, caption: `Pattern ${entry.number}` }));
