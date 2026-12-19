import {
  borderLayer,
  borderLine,
  borderStyle,
  hiddenBorder,
  regionsWith,
} from '../_build/design.js';

/* Look 01 · The Pink Cape — blouse with floor-length cape. */
const PINK = '#c93a5c';
const PINK_DEEP = '#a3243f';
const SAFFRON = '#e58a3a';
const GOLD_01 = '#d8a645';
const TEAL_01 = '#2f8a86';
const pinkCapeFloral = [
  [
    'kalamkari-bud-spray',
    {
      size: 54,
      spacingX: 22,
      spacingY: 18,
      colors: { primary: SAFFRON, secondary: GOLD_01, accent: '#3d55a0', ink: '#7a1a33' },
    },
  ],
  [
    'ajrakh-carnation-roundel',
    {
      repeat: 'diamond',
      size: 38,
      spacingX: 72,
      spacingY: 72,
      offsetX: 38,
      offsetY: 30,
      opacity: 0.9,
      colors: { primary: TEAL_01, secondary: SAFFRON, accent: '#f2ece2', ink: '#7a1a33' },
    },
  ],
];

/** Remix of Look 01: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_01_REMIX = {
  garmentId: 'blouse',
  name: 'The Pink Cape — remix',
  printPresetId: null,
  design: {
    palette: [PINK, PINK_DEEP, SAFFRON, GOLD_01, TEAL_01, '#3d55a0', '#6e9a3f', '#f2ece2'],
    regions: regionsWith(
      'l01',
      ['front', 'back', 'left-sleeve', 'right-sleeve', 'cape'],
      PINK,
      pinkCapeFloral,
    ),
    borders: {
      'neckline-border': borderStyle({
        width: 14,
        background: PINK_DEEP,
        outer: borderLine(GOLD_01, { width: 2, inset: 2 }),
        presetId: 'classic-zari-line',
      }),
      'sleeve-border': hiddenBorder(),
      'hem-border': borderStyle({
        width: 34,
        background: PINK_DEEP,
        outer: borderLine(GOLD_01, { width: 2, inset: 3 }),
        inner: borderLine(GOLD_01, { width: 2, inset: 3 }),
        layers: [
          borderLayer('l01-hem-band', 'ajrakh-quatrefoil', {
            size: 0.62,
            spacing: 8,
            colors: { primary: SAFFRON, secondary: TEAL_01, accent: GOLD_01, ink: '#5c1226' },
          }),
        ],
      }),
      'cape-border': borderStyle({
        width: 66,
        background: PINK,
        outer: borderLine(GOLD_01, { width: 2.5, inset: 3 }),
        inner: borderLine(GOLD_01, { width: 2.5, inset: 3 }),
        layers: [
          borderLayer('l01-cape-band', 'ajrakh-star-in-square', {
            size: 0.8,
            spacing: 10,
            rotation: 45,
            colors: { primary: SAFFRON, secondary: TEAL_01, accent: GOLD_01, ink: '#7a1a33' },
          }),
        ],
        presetId: 'ajrakh-star-band',
      }),
    },
    motifs: { front: [], back: [] },
    fabric: { textureId: 'silk', intensity: 0.45 },
  },
};
