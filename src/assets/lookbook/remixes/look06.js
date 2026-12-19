import {
  borderLayer,
  borderLine,
  borderStyle,
  printsFor,
  regionStyle,
  regionsWith,
} from '../_build/design.js';

/* Look 06 · Sovereign Paisley — yellow brocade longline coat with paisley borders. */
const BROCADE = '#f1c240';
const BROCADE_DEEP = '#d99a1e';
const RED_06 = '#c2232b';
const LEAF_06 = '#5f7f2f';
const brocadeScroll = [
  'kalamkari-tendril-scroll',
  {
    size: 130,
    spacingX: 10,
    spacingY: 10,
    opacity: 0.7,
    colors: { primary: BROCADE_DEEP, secondary: '#e8ae2c', accent: BROCADE_DEEP, ink: '#c48716' },
  },
];
const brocade = [
  brocadeScroll,
  [
    'ajrakh-quatrefoil',
    {
      repeat: 'scatter',
      size: 20,
      scatter: { seed: 11, density: 0.3, jitter: 0.8 },
      colors: { primary: '#d6407a', secondary: RED_06 },
    },
  ],
];

/** Remix of Look 06: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_06_REMIX = {
  garmentId: 'jacket',
  name: 'Sovereign Paisley — remix',
  printPresetId: 'archive-10',
  design: {
    palette: [BROCADE, BROCADE_DEEP, RED_06, LEAF_06, '#d6407a', '#e88a2a', '#1a1919'],
    regions: {
      ...regionsWith(
        'l06',
        ['front-left', 'front-right', 'back-body', 'left-sleeve', 'right-sleeve'],
        BROCADE,
        brocade,
      ),
      collar: regionStyle(BROCADE, printsFor('l06', 'collar', [brocadeScroll])),
    },
    borders: {
      'front-edge-border': borderStyle({
        width: 120,
        layers: [
          borderLayer('l06-edge-paisley', 'paisley-mughal', {
            size: 0.95,
            spacing: 260,
            colors: { primary: RED_06, secondary: '#e88a2a', accent: BROCADE, ink: LEAF_06 },
          }),
          borderLayer('l06-edge-vine', 'kalamkari-flowering-vine', {
            size: 0.8,
            spacing: 10,
            offset: 0.1,
            colors: { primary: LEAF_06, secondary: RED_06, accent: '#d6407a' },
          }),
        ],
        presetId: 'kalamkari-paisley-border',
      }),
      'hem-border': borderStyle({
        width: 40,
        background: BROCADE,
        outer: borderLine(RED_06, { width: 2, inset: 3 }),
        inner: borderLine(LEAF_06, { width: 2, inset: 3 }),
        layers: [
          borderLayer('l06-hem-kangura', 'ajrakh-kangura', {
            size: 0.55,
            spacing: 6,
            colors: { primary: LEAF_06, secondary: RED_06 },
          }),
        ],
        presetId: 'ajrakh-kangura-border',
      }),
      'cuff-border': borderStyle({
        width: 28,
        background: BROCADE,
        outer: borderLine(RED_06, { width: 1.5, inset: 2 }),
        inner: borderLine(RED_06, { width: 1.5, inset: 2 }),
        layers: [
          borderLayer('l06-cuff-diamond', 'ajrakh-star-in-square', {
            size: 0.6,
            spacing: 8,
            rotation: 45,
            colors: { primary: RED_06, secondary: LEAF_06 },
          }),
        ],
      }),
      'collar-border': borderStyle({
        width: 10,
        background: BROCADE_DEEP,
        presetId: 'classic-zari-line',
      }),
    },
    motifs: { front: [], back: [] },
    fabric: { textureId: 'brocade', intensity: 0.6 },
  },
};
