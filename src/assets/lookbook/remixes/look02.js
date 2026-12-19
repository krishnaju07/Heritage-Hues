import {
  borderLayer,
  borderLine,
  borderStyle,
  hiddenBorder,
  printsFor,
  regionStyle,
  regionsWith,
} from '../_build/design.js';

/* Look 02 · Gilded Tailoring — geometric Ajrakh jumpsuit, black tailoring, gold waist. */
const SAND_02 = '#e3c79f';
const BLACK_02 = '#1c1a1a';
const GOLD_02 = '#c9a046';
const starTile = [
  [
    'ajrakh-quatrefoil',
    {
      repeat: 'grid',
      size: 58,
      spacingX: 14,
      spacingY: 14,
      colors: { primary: '#d9692b', secondary: '#8e3f7a', accent: GOLD_02, ink: '#3b2a2a' },
    },
  ],
  [
    'ajrakh-star-in-square',
    {
      repeat: 'grid',
      size: 30,
      spacingX: 42,
      spacingY: 42,
      offsetX: 36,
      offsetY: 36,
      colors: { primary: '#2f8a8f', secondary: '#4467a8', accent: SAND_02, ink: '#3b2a2a' },
    },
  ],
];

/** Remix of Look 02: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_02_REMIX = {
  garmentId: 'jumpsuit',
  name: 'Gilded Tailoring — remix',
  printPresetId: 'archive-06',
  design: {
    palette: [SAND_02, '#d9692b', '#8e3f7a', '#2f8a8f', '#4467a8', GOLD_02, BLACK_02],
    regions: {
      ...regionsWith('l02', ['bodice', 'trousers'], SAND_02, starTile),
      waistband: regionStyle(
        GOLD_02,
        printsFor('l02', 'waistband', [
          [
            'geometric-chevron-stripe',
            {
              repeat: 'grid',
              size: 40,
              spacingX: 0,
              spacingY: 0,
              opacity: 0.7,
              colors: { primary: '#9c7a2c', secondary: '#e2c06a' },
            },
          ],
        ]),
      ),
      'left-sleeve': regionStyle(BLACK_02),
      'right-sleeve': regionStyle(BLACK_02),
    },
    borders: {
      'neckline-border': borderStyle({
        width: 16,
        background: BLACK_02,
        inner: borderLine(GOLD_02, { width: 2, inset: 2 }),
      }),
      'waist-border': borderStyle({
        width: 22,
        background: '#b8913c',
        outer: borderLine('#7d5f22', { width: 1.5, inset: 1 }),
        inner: borderLine('#7d5f22', { width: 1.5, inset: 1 }),
        layers: [
          borderLayer('l02-waist-chain', 'ajrakh-chevron', {
            size: 0.6,
            spacing: 4,
            colors: { primary: '#e2c06a', secondary: '#9c7a2c' },
          }),
        ],
        presetId: 'ajrakh-chevron-band',
      }),
      'hem-border': borderStyle({
        width: 70,
        background: BLACK_02,
        outer: borderLine(GOLD_02, { width: 4, inset: 0 }),
      }),
      'sleeve-border': hiddenBorder(),
    },
    motifs: { front: [], back: [] },
    fabric: { textureId: 'silk', intensity: 0.4 },
  },
};
