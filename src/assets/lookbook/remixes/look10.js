import {
  borderLayer,
  borderLine,
  borderStyle,
  hiddenBorder,
  placedMotif,
  regionsWith,
} from '../_build/design.js';

/*
 * Look 10 · Mehfil Bloom — black kurta with placed multicolour floral embroidery.
 * Placed on the wearer's right chest (screen left of the placket) of the kurta flat, whose
 * front body spans x 428–772, y 372–1162 (placket x 581–619): star a third of the way down,
 * vines from the neckline to the hip, as in the photographs.
 */
const INK_BLACK = '#161415';
const BLUE_10 = '#2a72c8';
const VERMILION = '#e0302a';
const YELLOW_10 = '#f2b81f';
const SKY_10 = '#6fb3e4';
// Kalamkari vine slots: stems and leaves are the indigo slot (secondary), flowers primary.
const VINE = { primary: VERMILION, secondary: BLUE_10, accent: YELLOW_10, ink: SKY_10 };
const embroidery = (key, motifId, options) =>
  placedMotif(`l10-${key}`, motifId, {
    groupId: 'grp_l10-embroidery',
    clip: 'front-body',
    ...options,
  });

/** Remix of Look 10: the design the studio opens (docs/ARCHITECTURE.md §7.5). */
export const LOOK_10_REMIX = {
  garmentId: 'kurta',
  name: 'Mehfil Bloom — remix',
  printPresetId: 'archive-05',
  design: {
    palette: [INK_BLACK, BLUE_10, VERMILION, YELLOW_10, SKY_10, '#c9a046', '#4b9a3c'],
    regions: regionsWith(
      'l10',
      [
        'front-body',
        'back-body',
        'neckline',
        'collar',
        'left-sleeve',
        'right-sleeve',
        'cuffs',
        'placket',
      ],
      INK_BLACK,
    ),
    borders: {
      'bottom-border': hiddenBorder(),
      'neckline-border': hiddenBorder(),
      'sleeve-border': borderStyle({
        width: 30,
        background: INK_BLACK,
        outer: borderLine('#c9a046', { width: 2, inset: 3 }),
        inner: borderLine('#c9a046', { width: 2, inset: 3 }),
        layers: [
          borderLayer('l10-cuff-dots', 'geometric-dot', {
            size: 0.36,
            spacing: 10,
            colors: { primary: '#c9a046' },
          }),
        ],
        presetId: 'classic-zari-line',
      }),
      'placket-border': hiddenBorder(),
    },
    motifs: {
      front: [
        embroidery('vine-upper', 'kalamkari-flowering-vine', {
          name: 'Embroidered vine',
          x: 506,
          y: 530,
          width: 110,
          height: 250,
          rotation: -6,
          colors: VINE,
        }),
        embroidery('vine-lower', 'kalamkari-flowering-vine', {
          name: 'Embroidered vine, lower',
          x: 492,
          y: 850,
          width: 120,
          height: 290,
          rotation: 10,
          flipX: true,
          colors: VINE,
        }),
        embroidery('star', 'ajrakh-eight-point-star', {
          name: 'Star flower',
          x: 528,
          y: 640,
          width: 150,
          colors: { primary: YELLOW_10, secondary: BLUE_10, accent: SKY_10, ink: VERMILION },
        }),
        embroidery('marigold', 'floral-marigold', {
          name: 'Vermilion bloom',
          x: 552,
          y: 468,
          width: 56,
          colors: { primary: VERMILION, secondary: YELLOW_10 },
        }),
        embroidery('spray', 'floral-jasmine-spray', {
          name: 'Blue spray',
          x: 468,
          y: 752,
          width: 74,
          colors: { primary: BLUE_10, secondary: SKY_10 },
        }),
        embroidery('bloom-blue', 'floral-daisy-medallion', {
          name: 'Blue bloom',
          x: 488,
          y: 420,
          width: 48,
          colors: { primary: SKY_10, secondary: BLUE_10, accent: YELLOW_10 },
        }),
        embroidery('bloom-red', 'floral-marigold', {
          name: 'Vermilion bloom, chest',
          x: 452,
          y: 706,
          width: 50,
          colors: { primary: VERMILION, secondary: YELLOW_10 },
        }),
        embroidery('bloom-yellow', 'floral-marigold', {
          name: 'Yellow bloom, hip',
          x: 502,
          y: 930,
          width: 54,
          colors: { primary: YELLOW_10, secondary: VERMILION },
        }),
        embroidery('daisy', 'floral-daisy-medallion', {
          name: 'Yellow bloom',
          x: 478,
          y: 1012,
          width: 62,
          colors: { primary: YELLOW_10, secondary: VERMILION, accent: BLUE_10 },
        }),
      ],
      back: [],
    },
    fabric: { textureId: 'cotton', intensity: 0.5 },
  },
};
