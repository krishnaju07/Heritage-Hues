import { hiddenBorder, placedMotif, regionsWith } from '../_build/design.js';

/*
 * Look 05 · Plum Monochrome — Ajrakh diamond-medallion silk shirt with a floral collar accent.
 * The accent sits where the collar points meet above the placket of the shirt flat (collar
 * y 408–556, placket from y 482 at x 584–616), as the brooch does in the photographs.
 */
const PLUM = '#6c2f6b';
const RED_05 = '#c02a44';
const florets = [
  'floral-marigold',
  {
    repeat: 'scatter',
    size: 26,
    scatter: { seed: 5, density: 0.35, jitter: 0.7 },
    colors: { primary: RED_05, secondary: '#8e1d3a' },
  },
];
// Jaal lattice: the indigo lines (secondary) become madder red, the rosettes (primary)
// lavender, so the plum ground shows through as in the photographs.
const diamondJaal = [
  [
    'ajrakh-jaal-lattice',
    {
      repeat: 'grid',
      size: 170,
      spacingX: 0,
      spacingY: 0,
      colors: { primary: '#a183c8', secondary: RED_05, accent: '#f0c9a0', ink: '#3d1640' },
    },
  ],
  florets,
];

/** Remix of Look 05: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_05_REMIX = {
  garmentId: 'shirt',
  name: 'Plum Monochrome — remix',
  printPresetId: null,
  design: {
    palette: [PLUM, RED_05, '#a183c8', '#4a1f3c', '#f0c9a0', '#e9b32a', '#d96b2b'],
    regions: {
      ...regionsWith(
        'l05',
        ['front-body', 'back-body', 'yoke', 'left-sleeve', 'right-sleeve'],
        PLUM,
        diamondJaal,
      ),
      ...regionsWith('l05', ['collar', 'placket', 'cuffs', 'pocket'], PLUM, [florets]),
    },
    borders: {
      'placket-border': hiddenBorder(),
      'hem-border': hiddenBorder(),
      'cuff-border': hiddenBorder(),
      'collar-border': hiddenBorder(),
    },
    motifs: {
      front: [
        placedMotif('l05-collar-bloom', 'floral-bloom-roundel', {
          name: 'Floral collar accent',
          x: 600,
          y: 500,
          width: 86,
          colors: { primary: '#e9b32a', secondary: RED_05, accent: '#d96b2b', ink: '#f4efe6' },
        }),
      ],
      back: [],
    },
    fabric: { textureId: 'silk', intensity: 0.45 },
  },
};
