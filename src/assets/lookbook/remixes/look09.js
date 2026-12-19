import {
  borderLayer,
  borderLine,
  borderStyle,
  hiddenBorder,
  printsFor,
  regionStyle,
  regionsWith,
} from '../_build/design.js';

/* Look 09 · Ochre Reverie — maroon leaf-motif co-ord with ochre, as a lehenga. */
const MAROON = '#742019';
const OCHRE = '#e3a133';
const MUSTARD = '#dfa12a';
const leafButi = (size) => [
  'kalamkari-mango-leaf',
  {
    size,
    spacingX: 34,
    spacingY: 28,
    // Ochre leaf, a lighter rim, madder veins: the leaf keeps its drawn outline on maroon.
    colors: { primary: OCHRE, secondary: '#7a2a16', accent: '#f0b445', ink: '#5a1610' },
  },
];

/** Remix of Look 09: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_09_REMIX = {
  garmentId: 'lehenga',
  name: 'Ochre Reverie — remix',
  printPresetId: null,
  design: {
    palette: [MAROON, OCHRE, MUSTARD, '#b8681a', '#410e07', '#1f5b3f'],
    regions: {
      ...regionsWith('l09', ['skirt', 'kali-panels', 'choli'], MAROON, [leafButi(76)]),
      waistband: regionStyle(MAROON, printsFor('l09', 'waistband', [leafButi(40)])),
      // The structured mustard overcoat, carried into the sleeves.
      'choli-sleeves': regionStyle(MUSTARD),
    },
    borders: {
      'hem-border': borderStyle({
        width: 54,
        background: MAROON,
        outer: borderLine(OCHRE, { width: 3, inset: 3 }),
        inner: borderLine(OCHRE, { width: 2, inset: 3 }),
        layers: [
          borderLayer('l09-hem-leaves', 'floral-leaf-sprig', {
            size: 0.7,
            spacing: 10,
            rotation: 90,
            arrangement: 'alternate',
            colors: { primary: OCHRE, secondary: '#b8681a' },
          }),
        ],
        presetId: 'kalamkari-vine-border',
      }),
      'waist-border': borderStyle({
        width: 14,
        background: MUSTARD,
        presetId: 'classic-zari-line',
      }),
      'sleeve-border': hiddenBorder(),
      'kali-border': borderStyle({ width: 8, outer: borderLine(OCHRE, { width: 1.5, inset: 0 }) }),
    },
    motifs: { front: [], back: [] },
    fabric: { textureId: 'khadi', intensity: 0.55 },
  },
};
