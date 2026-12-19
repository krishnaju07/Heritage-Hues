import {
  borderLayer,
  borderLine,
  borderStyle,
  hiddenBorder,
  printsFor,
  regionStyle,
  regionsWith,
} from '../_build/design.js';

/* Look 07 · Terracotta Bloom — terracotta geometric Ajrakh on sand, sheer yoke. */
const SAND_07 = '#deb08e';
const TERRACOTTA = '#9c4a2c';
const TERRACOTTA_DEEP = '#7a3517';
const terracottaGeometry = [
  [
    'ajrakh-rosette',
    {
      size: 96,
      spacingX: 40,
      spacingY: 34,
      colors: {
        primary: TERRACOTTA,
        secondary: SAND_07,
        accent: TERRACOTTA_DEEP,
        ink: TERRACOTTA_DEEP,
      },
    },
  ],
  [
    'ajrakh-star-in-square',
    {
      size: 60,
      spacingX: 76,
      spacingY: 70,
      offsetX: 68,
      offsetY: 52,
      colors: { primary: TERRACOTTA, secondary: '#c8835e', accent: SAND_07, ink: TERRACOTTA_DEEP },
    },
  ],
];

/** Remix of Look 07: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_07_REMIX = {
  garmentId: 'maxi-dress',
  name: 'Terracotta Bloom — remix',
  printPresetId: null,
  design: {
    palette: [SAND_07, TERRACOTTA, TERRACOTTA_DEEP, '#c8835e', '#efc9ad', '#f2ede4'],
    regions: {
      ...regionsWith(
        'l07',
        ['bodice', 'skirt', 'left-sleeve', 'right-sleeve'],
        SAND_07,
        terracottaGeometry,
      ),
      // The sheer high-neck yoke: same sand dye, most of the stage showing through.
      yoke: regionStyle('#e3b898', [], { opacity: 0.42 }),
      cuffs: regionStyle(
        SAND_07,
        printsFor('l07', 'cuffs', [
          [
            'geometric-zigzag',
            {
              repeat: 'grid',
              size: 24,
              spacingX: 4,
              spacingY: 10,
              colors: { primary: TERRACOTTA },
            },
          ],
        ]),
      ),
      belt: regionStyle(
        SAND_07,
        printsFor('l07', 'belt', [
          [
            'ajrakh-kangura',
            {
              repeat: 'grid',
              size: 26,
              spacingX: 4,
              spacingY: 4,
              colors: { primary: TERRACOTTA, secondary: TERRACOTTA_DEEP },
            },
          ],
        ]),
      ),
    },
    borders: {
      'hem-border': hiddenBorder(),
      'yoke-border': borderStyle({
        width: 30,
        background: SAND_07,
        outer: borderLine(TERRACOTTA, { width: 2, inset: 2 }),
        inner: borderLine(TERRACOTTA, { width: 2, inset: 2 }),
        layers: [
          borderLayer('l07-yoke-chevron', 'ajrakh-chevron', {
            size: 0.6,
            spacing: 6,
            colors: { primary: TERRACOTTA, secondary: TERRACOTTA_DEEP },
          }),
        ],
        presetId: 'ajrakh-chevron-band',
      }),
      'cuff-border': hiddenBorder(),
      'slit-border': hiddenBorder(),
    },
    motifs: { front: [], back: [] },
    fabric: { textureId: 'cotton', intensity: 0.45 },
  },
};
