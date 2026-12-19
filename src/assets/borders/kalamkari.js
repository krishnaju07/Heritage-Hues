/* Kalamkari botanical borders: pen-drawn vines, lotuses, birds and paisley bushes. */
import { borderPreset, edgeLine } from './_layer.js';

const IVORY = '#f2e6cc';
const ALIZARIN = '#b23a2e';
const INDIGO = '#2c4d7e';
const OCHRE = '#d9a13b';
const BLACK = '#1d1714';
const PEN = { primary: ALIZARIN, secondary: INDIGO, accent: OCHRE, ink: BLACK };
const dots = (color) => ({ primary: color, secondary: color, accent: color, ink: color });

export const KALAMKARI_BORDERS = [
  borderPreset({
    id: 'kalamkari-vine-border',
    name: 'Flowering vine',
    family: 'kalamkari',
    description: 'A continuous bel of flowers, buds and leaves on ivory between alizarin and ink rules.',
    width: 64,
    background: IVORY,
    outer: edgeLine(ALIZARIN, 3, 2),
    inner: edgeLine(BLACK, 1.5, 2),
    layers: [['kalamkari-flowering-vine', { size: 0.92, spacing: 0, colors: PEN }]],
  }),
  borderPreset({
    id: 'kalamkari-lotus-border',
    name: 'Lotus row',
    family: 'kalamkari',
    description: 'Upright lotuses on their leaves, spaced like a temple-cloth border.',
    width: 84,
    background: IVORY,
    outer: edgeLine(BLACK, 3, 2),
    inner: edgeLine(ALIZARIN, 2, 3),
    layers: [
      ['kalamkari-lotus', { size: 0.82, spacing: 22, offset: -0.02, colors: PEN }],
      ['geometric-dot', { size: 0.1, spacing: 7, offset: -0.42, colors: dots(ALIZARIN) }],
    ],
  }),
  borderPreset({
    id: 'kalamkari-paisley-border',
    name: 'Paisley bush',
    family: 'kalamkari',
    description: 'Flame paisleys rising from curling vine bushes over a beaded rule: the band of Print Archive 10.',
    width: 110,
    background: null,
    outer: edgeLine('#e0402a', 2, 3),
    inner: edgeLine('#5f9e2c', 1.5, 2),
    layers: [
      ['paisley-vine', { size: 0.84, spacing: 12, offset: 0.02 }],
      ['geometric-dot', { size: 0.1, spacing: 9, offset: -0.42, colors: dots('#d8283a') }],
      ['floral-buti', { size: 0.2, spacing: 70, offset: 0.36, colors: { primary: '#5f9e2c', secondary: '#5f9e2c', accent: '#ec4a24', ink: '#3a2a10' } }],
    ],
  }),
  borderPreset({
    id: 'kalamkari-paisley-aubergine',
    name: 'Aubergine paisley band',
    family: 'kalamkari',
    description: 'Orange flame paisleys and gold vines on deep purple with a bead row: the band of Print Archive 09.',
    width: 120,
    background: '#5a0a78',
    outer: edgeLine('#f2a01e', 2, 3),
    inner: edgeLine('#c8b02a', 1.5, 3),
    layers: [
      ['paisley-vine', { size: 0.8, spacing: 12, offset: 0.04, colors: { primary: '#f26a1b', secondary: '#c8b02a', accent: '#fbd23a', ink: '#3a0a40' } }],
      ['geometric-dot', { size: 0.1, spacing: 6, offset: 0.42, colors: dots('#f2a01e') }],
      ['geometric-dot', { size: 0.1, spacing: 5, offset: -0.42, colors: dots('#e04a8a') }],
    ],
  }),
  borderPreset({
    id: 'kalamkari-tendril-border',
    name: 'Tendril scroll',
    family: 'kalamkari',
    description: 'Spiralling volutes off a running stem, for cuffs, plackets and necklines.',
    width: 56,
    background: IVORY,
    outer: edgeLine(BLACK, 2, 2),
    inner: edgeLine(BLACK, 2, 2),
    layers: [['kalamkari-tendril-scroll', { size: 0.94, spacing: 0, colors: PEN }]],
  }),
  borderPreset({
    id: 'kalamkari-bud-border',
    name: 'Bud spray',
    family: 'kalamkari',
    description: 'Fans of unopened buds, alternating in direction, on an ochre-ruled ivory band.',
    width: 76,
    background: IVORY,
    outer: edgeLine(OCHRE, 3, 2),
    inner: edgeLine(OCHRE, 1.5, 2),
    layers: [['kalamkari-bud-spray', { size: 0.86, spacing: 10, arrangement: 'alternate', colors: PEN }]],
  }),
  borderPreset({
    id: 'kalamkari-mango-toran',
    name: 'Mango leaf toran',
    family: 'kalamkari',
    description: 'Mango leaves hung like a doorway toran from an alizarin rule.',
    width: 80,
    background: null,
    outer: edgeLine(false),
    inner: edgeLine(ALIZARIN, 4, 0),
    layers: [
      ['kalamkari-mango-leaf', { size: 0.84, spacing: 4, rotation: 180, offset: 0.06, colors: { primary: '#4f6b3a', secondary: OCHRE, accent: ALIZARIN, ink: BLACK } }],
      ['geometric-dot', { size: 0.1, spacing: 22, offset: 0.43, colors: dots(OCHRE) }],
    ],
  }),
  borderPreset({
    id: 'kalamkari-peacock-border',
    name: 'Peacock procession',
    family: 'kalamkari',
    description: 'Peacocks turned to face each other in pairs, for hems of lehengas and sarees.',
    width: 120,
    background: IVORY,
    outer: edgeLine(BLACK, 3, 2),
    inner: edgeLine(ALIZARIN, 2, 3),
    layers: [['kalamkari-peacock', { size: 0.84, spacing: 26, arrangement: 'alternate' }]],
  }),
  borderPreset({
    id: 'kalamkari-parrot-border',
    name: 'Parrot pairs',
    family: 'kalamkari',
    description: 'Ringneck parrots on their branches, paired face to face.',
    width: 100,
    background: '#f3e2bf',
    outer: edgeLine('#4f7a3a', 3, 2),
    inner: edgeLine('#4f7a3a', 1.5, 2),
    layers: [['kalamkari-parrot', { size: 0.86, spacing: 20, arrangement: 'alternate' }]],
  }),
  borderPreset({
    id: 'kalamkari-elephant-procession',
    name: 'Elephant procession',
    family: 'kalamkari',
    description: 'Caparisoned elephants in procession, the royal border of Machilipatnam cloths.',
    width: 110,
    background: IVORY,
    outer: edgeLine(BLACK, 3, 2),
    inner: edgeLine(OCHRE, 2, 3),
    layers: [['kalamkari-elephant', { size: 0.8, spacing: 22, colors: PEN }]],
  }),
];
