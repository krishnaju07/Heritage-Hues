import { hiddenBorder, regionStyle, regionsWith } from '../_build/design.js';

/* Look 08 · Nocturne Drape — deep-purple tunic with ornamental Ajrakh motifs. */
const NIGHT = '#2b1838';
const tonalOgee = [
  'geometric-ogee',
  {
    repeat: 'grid',
    size: 150,
    spacingX: 0,
    spacingY: 0,
    opacity: 0.55,
    colors: { primary: '#4a2a60', secondary: '#3a2148' },
  },
];
// The tunic's stacked jewel-toned fleur, drawn with the symmetric Kalamkari lotus: petals
// (primary) pink, petal hearts (accent) turquoise, curling leaves (secondary) royal blue.
const ornamental = [
  tonalOgee,
  [
    'kalamkari-lotus',
    {
      // One column of large fleurs down the tunic, as in the photographs (cell wider than the body).
      size: 240,
      spacingX: 120,
      spacingY: 20,
      colors: { primary: '#e0387f', secondary: '#2f63c4', accent: '#36b0a3', ink: '#c7663a' },
    },
  ],
];

/** Remix of Look 08: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_08_REMIX = {
  garmentId: 'kurta',
  name: 'Nocturne Drape — remix',
  printPresetId: 'archive-02',
  design: {
    palette: ['#3a2148', NIGHT, '#e0387f', '#36b0a3', '#2f63c4', '#c7663a', '#121011'],
    regions: {
      ...regionsWith('l08', ['front-body', 'back-body'], NIGHT, ornamental),
      ...regionsWith('l08', ['left-sleeve', 'right-sleeve', 'placket'], NIGHT, [tonalOgee]),
      neckline: regionStyle(NIGHT),
      collar: regionStyle(NIGHT),
      cuffs: regionStyle(NIGHT),
    },
    borders: {
      'bottom-border': hiddenBorder(),
      'neckline-border': hiddenBorder(),
      'sleeve-border': hiddenBorder(),
      'placket-border': hiddenBorder(),
    },
    motifs: { front: [], back: [] },
    fabric: { textureId: 'wool', intensity: 0.4 },
  },
};
