/*
 * Studio extras: two designs that are not looks in the PDF but continue its Print
 * Archive onto the drapes the collection does not show (a saree and a dupatta).
 */
import {
  borderLayer,
  borderLine,
  borderStyle,
  regionStyle,
  regionsWith,
  printsFor,
} from '../_build/design.js';

/* Print Archive 09 — purple paisley border field, as a saree. */
const VIOLET = '#5e0a7a';
const VIOLET_DEEP = '#46055a';
const ORCHID = '#9f2e7a';
const ORANGE_09 = '#f07c30';
const MARIGOLD_09 = '#f2c230';
const LEAF_09 = '#6a9a35';
const PAISLEY_09 = { primary: ORANGE_09, secondary: MARIGOLD_09, accent: LEAF_09, ink: ORCHID };
const violetField = [
  [
    'geometric-ogee',
    {
      repeat: 'grid',
      size: 90,
      spacingX: 0,
      spacingY: 0,
      opacity: 0.55,
      colors: { primary: '#6f1a8c', secondary: VIOLET },
    },
  ],
  [
    'ajrakh-dot-grid',
    {
      repeat: 'grid',
      size: 28,
      spacingX: 18,
      spacingY: 18,
      opacity: 0.6,
      colors: { primary: ORCHID },
    },
  ],
];
const paisleyBand = (key, width) =>
  borderStyle({
    width,
    background: VIOLET_DEEP,
    outer: borderLine(MARIGOLD_09, { width: 3, inset: 3 }),
    inner: borderLine(ORANGE_09, { width: 2, inset: 4 }),
    layers: [
      borderLayer(`${key}-paisley`, 'paisley-buta', {
        size: 0.72,
        spacing: 20,
        colors: PAISLEY_09,
      }),
      borderLayer(`${key}-vine`, 'kalamkari-tendril-scroll', {
        size: 0.28,
        spacing: 4,
        offset: 0.38,
        colors: { primary: LEAF_09, secondary: MARIGOLD_09 },
      }),
    ],
    presetId: 'kalamkari-paisley-border',
  });
const budBand = (key) =>
  borderStyle({
    width: 32,
    background: VIOLET_DEEP,
    outer: borderLine(MARIGOLD_09, { width: 2, inset: 2 }),
    inner: borderLine(MARIGOLD_09, { width: 2, inset: 2 }),
    layers: [
      borderLayer(`${key}-buds`, 'kalamkari-bud-spray', {
        size: 0.6,
        spacing: 12,
        colors: { primary: ORANGE_09, secondary: LEAF_09, accent: MARIGOLD_09 },
      }),
    ],
  });

const archiveSaree = {
  id: 'archive-09-saree',
  archiveNumber: '09',
  printPresetId: 'archive-09',
  title: 'Paisley Border Saree',
  description:
    'A violet silk saree drawn from Print Archive 09: a tonal ogee field above a deep border of orange paisleys and green vines, repeated across the pallu.',
  remix: {
    garmentId: 'saree',
    name: 'Paisley Border Saree',
    design: {
      palette: [VIOLET, VIOLET_DEEP, ORCHID, ORANGE_09, MARIGOLD_09, LEAF_09, '#6b4798'],
      regions: {
        ...regionsWith('x09', ['body', 'pleats'], VIOLET, violetField),
        pallu: regionStyle(
          VIOLET_DEEP,
          printsFor('x09', 'pallu', [
            ['paisley-vine', { size: 150, spacingX: 24, spacingY: 20, colors: PAISLEY_09 }],
          ]),
        ),
        ...regionsWith('x09', ['blouse', 'blouse-sleeves'], ORCHID, [
          [
            'ajrakh-dot-grid',
            {
              repeat: 'grid',
              size: 22,
              spacingX: 14,
              spacingY: 14,
              colors: { primary: MARIGOLD_09 },
            },
          ],
        ]),
      },
      borders: {
        'top-border': budBand('x09-top'),
        'bottom-border': paisleyBand('x09-bottom', 150),
        'side-border': budBand('x09-side'),
        'pallu-border': paisleyBand('x09-pallu', 120),
      },
      motifs: { front: [], back: [] },
      fabric: { textureId: 'silk', intensity: 0.5 },
    },
  },
};

/* Print Archive 10 — yellow dot field with a paisley border, as a dupatta. */
const CANARY = '#f9e21a';
const ORANGE_10 = '#e06122';
const LIME_10 = '#8fb52a';
const LEAF_10 = '#4b7a24';
const PAISLEY_10 = { primary: ORANGE_10, secondary: LIME_10, accent: '#e8b818', ink: LEAF_10 };

const archiveDupatta = {
  id: 'archive-10-dupatta',
  archiveNumber: '10',
  printPresetId: 'archive-10',
  title: 'Paisley End Dupatta',
  description:
    'A sheer canary dupatta drawn from Print Archive 10: a field of small maroon drops, finished at each end with orange paisleys in green foliage.',
  remix: {
    garmentId: 'dupatta',
    name: 'Paisley End Dupatta',
    design: {
      palette: [CANARY, ORANGE_10, LIME_10, LEAF_10, '#a33a4a', '#e8b818'],
      regions: {
        field: regionStyle(
          CANARY,
          printsFor('x10', 'field', [
            [
              'paisley-droplet',
              { size: 18, spacingX: 52, spacingY: 48, colors: { primary: '#a33a4a' } },
            ],
          ]),
        ),
        'end-panels': regionStyle(
          CANARY,
          printsFor('x10', 'end-panels', [
            ['paisley-vine', { size: 120, spacingX: 20, spacingY: 18, colors: PAISLEY_10 }],
          ]),
        ),
      },
      borders: {
        'long-borders': borderStyle({
          width: 24,
          background: CANARY,
          outer: borderLine(ORANGE_10, { width: 2, inset: 2 }),
          inner: borderLine(LEAF_10, { width: 1.5, inset: 2 }),
          layers: [
            borderLayer('x10-long-dots', 'geometric-dot', {
              size: 0.4,
              spacing: 10,
              colors: { primary: ORANGE_10 },
            }),
          ],
          presetId: 'classic-zari-line',
        }),
        'end-borders': borderStyle({
          width: 140,
          background: CANARY,
          outer: borderLine(ORANGE_10, { width: 2.5, inset: 3 }),
          inner: borderLine(LEAF_10, { width: 2, inset: 3 }),
          layers: [
            borderLayer('x10-end-paisley', 'paisley-buta', {
              size: 0.8,
              spacing: 16,
              colors: PAISLEY_10,
            }),
            borderLayer('x10-end-leaves', 'floral-leaf-sprig', {
              size: 0.4,
              spacing: 8,
              offset: 0.36,
              colors: { primary: LEAF_10, secondary: LIME_10 },
            }),
          ],
          presetId: 'kalamkari-paisley-border',
        }),
      },
      motifs: { front: [], back: [] },
      fabric: { textureId: 'chanderi', intensity: 0.4 },
    },
  },
};

/** Studio extras in display order (not looks; inspired by the Print Archive). */
export const STUDIO_EXTRA_ENTRIES = [archiveSaree, archiveDupatta];
