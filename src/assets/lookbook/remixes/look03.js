import { hiddenBorder, printsFor, regionStyle, regionsWith } from '../_build/design.js';

/*
 * Look 03 · Botanical Suiting — chartreuse blazer with Kalamkari bird cartouches.
 * Each cartouche is two registered layers: a black mihrab arch, and a peacock centred on it.
 * Both use the same cell (size + spacing = 190 × 170), so the birds sit inside the arches.
 */
const CHARTREUSE = '#bdb12c';
const CARTOUCHE = { primary: '#1f1d19', secondary: '#1f1d19', accent: '#e7c23b', ink: '#1f1d19' };
const BIRD = { primary: '#d14b40', secondary: '#5c86b7', accent: '#e7c23b', ink: '#f2e6b8' };
const dots = [
  'geometric-dot',
  { repeat: 'grid', size: 12, spacingX: 30, spacingY: 30, colors: { primary: '#e6df8d' } },
];
const cartouches = (scale) => [
  [
    'ajrakh-mihrab',
    {
      size: Math.round(120 * scale),
      spacingX: Math.round(70 * scale),
      spacingY: Math.round(50 * scale),
      colors: CARTOUCHE,
    },
  ],
  [
    'kalamkari-peacock',
    {
      size: Math.round(80 * scale),
      spacingX: Math.round(110 * scale),
      spacingY: Math.round(90 * scale),
      colors: BIRD,
    },
  ],
];
const botanical = [
  dots,
  ...cartouches(1),
  [
    'ajrakh-eight-point-star',
    {
      repeat: 'scatter',
      size: 16,
      opacity: 0.85,
      scatter: { seed: 3, density: 0.25, jitter: 0.8 },
      colors: { primary: '#cf5a7d' },
    },
  ],
];

/** Remix of Look 03: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_03_REMIX = {
  garmentId: 'blazer',
  name: 'Botanical Suiting — remix',
  printPresetId: 'archive-07',
  design: {
    palette: [CHARTREUSE, '#1f1d19', '#e7c23b', '#d14b40', '#5c86b7', '#e6df8d', '#cf5a7d'],
    regions: {
      ...regionsWith(
        'l03',
        ['front-body', 'back-body', 'left-sleeve', 'right-sleeve'],
        CHARTREUSE,
        botanical,
      ),
      lapels: regionStyle(CHARTREUSE, printsFor('l03', 'lapels', [dots, ...cartouches(0.75)])),
      collar: regionStyle(CHARTREUSE, printsFor('l03', 'collar', [dots])),
      pockets: regionStyle(
        CHARTREUSE,
        printsFor('l03', 'pockets', [
          dots,
          ['kalamkari-parrot', { repeat: 'single', size: 90, colors: BIRD }],
        ]),
      ),
    },
    borders: {
      'lapel-border': hiddenBorder(),
      'hem-border': hiddenBorder(),
      'cuff-border': hiddenBorder(),
      'pocket-border': hiddenBorder(),
    },
    motifs: { front: [], back: [] },
    fabric: { textureId: 'wool', intensity: 0.55 },
  },
};
