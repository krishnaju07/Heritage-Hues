import {
  borderLine,
  borderStyle,
  hiddenBorder,
  printsFor,
  regionStyle,
  regionsWith,
} from '../_build/design.js';

/* Look 04 · Crimson Lattice Maxi — cream paisley maxi, crimson lattice yoke, pink belt. */
const CREAM = '#f1d9ac';
const CRIMSON = '#d01f4c';
const paisleyStripe = [
  [
    'paisley-keri',
    {
      size: 86,
      spacingX: 44,
      spacingY: 34,
      colors: { primary: '#e07a1c', secondary: '#d8452e', accent: '#6f9b3a', ink: '#2c8f8c' },
    },
  ],
  [
    'floral-leaf-sprig',
    {
      size: 34,
      spacingX: 96,
      spacingY: 86,
      offsetX: 65,
      offsetY: 60,
      colors: { primary: '#2c8f8c', secondary: '#e8b52c', accent: CRIMSON },
    },
  ],
];

/** Remix of Look 04: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_04_REMIX = {
  garmentId: 'maxi-dress',
  name: 'Crimson Lattice Maxi — remix',
  printPresetId: 'archive-08',
  design: {
    palette: [CREAM, CRIMSON, '#e07a1c', '#d8452e', '#6f9b3a', '#2c8f8c', '#e8b52c', '#1d1a19'],
    regions: {
      ...regionsWith(
        'l04',
        ['bodice', 'skirt', 'left-sleeve', 'right-sleeve', 'cuffs'],
        CREAM,
        paisleyStripe,
      ),
      yoke: regionStyle(
        CRIMSON,
        printsFor('l04', 'yoke', [
          [
            'geometric-diamond-lattice',
            {
              repeat: 'grid',
              size: 46,
              spacingX: 0,
              spacingY: 0,
              colors: { primary: '#9e1236', secondary: CRIMSON },
            },
          ],
        ]),
      ),
      belt: regionStyle('#d6246b'),
    },
    borders: {
      'hem-border': hiddenBorder(),
      'yoke-border': borderStyle({ width: 14, background: CRIMSON }),
      'cuff-border': hiddenBorder(),
      'slit-border': borderStyle({
        width: 12,
        outer: borderLine(CRIMSON, { width: 2.5, inset: 1 }),
      }),
    },
    motifs: { front: [], back: [] },
    fabric: { textureId: 'silk', intensity: 0.35 },
  },
};
