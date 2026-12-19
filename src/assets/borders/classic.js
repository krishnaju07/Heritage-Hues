/* Classic borders: zari line, temple, scallop, picot and lehariya. */
import { borderPreset, edgeLine } from './_layer.js';

const ZARI = '#c9a24a';
const OXBLOOD = '#6b1e2e';
const IVORY = '#f3e7cf';
const all = (color) => ({ primary: color, secondary: color, accent: color, ink: color });

export const CLASSIC_BORDERS = [
  borderPreset({
    id: 'classic-zari-line',
    name: 'Zari line',
    family: 'classic',
    description: 'A narrow woven-gold edge: two zari rules with a beaded thread between.',
    width: 20,
    background: null,
    outer: edgeLine(ZARI, 3, 1),
    inner: edgeLine(ZARI, 1.5, 1),
    layers: [['geometric-dot', { size: 0.2, spacing: 5, offset: 0.06, colors: all(ZARI) }]],
  }),
  borderPreset({
    id: 'classic-temple',
    name: 'Temple border',
    family: 'classic',
    description: 'Kanjivaram gopuram spires in zari gold rising from an oxblood selvedge.',
    width: 90,
    background: OXBLOOD,
    outer: edgeLine(ZARI, 4, 0),
    inner: edgeLine(ZARI, 2, 2),
    layers: [['geometric-temple-spire', { mode: 'strip', size: 0.84, spacing: 0, offset: -0.06, colors: { primary: ZARI, secondary: OXBLOOD, accent: IVORY, ink: '#2a1a14' } }]],
  }),
  borderPreset({
    id: 'classic-scallop',
    name: 'Scallop edge',
    family: 'classic',
    description: 'Faced half-moon scallops for hems and dupatta ends.',
    width: 44,
    background: null,
    outer: edgeLine(false),
    inner: edgeLine('#1f2c55', 2, 0),
    layers: [['geometric-scallop', { mode: 'strip', size: 0.6, spacing: 0, offset: -0.2 }]],
  }),
  borderPreset({
    id: 'classic-picot',
    name: 'Picot edge',
    family: 'classic',
    description: 'A row of tiny picot loops along the very edge, with a hairline inside.',
    width: 16,
    background: null,
    outer: edgeLine(false),
    inner: edgeLine(ZARI, 1, 1),
    layers: [['geometric-dot', { size: 0.42, spacing: 1.5, offset: -0.22, colors: { primary: ZARI, secondary: IVORY, accent: ZARI, ink: ZARI } }]],
  }),
  borderPreset({
    id: 'classic-lehariya',
    name: 'Lehariya band',
    family: 'classic',
    description: 'A Rajasthani wave band in indigo and madder, as a continuous strip.',
    width: 48,
    background: IVORY,
    outer: edgeLine('#1f2c55', 2, 1),
    inner: edgeLine('#1f2c55', 2, 1),
    layers: [['geometric-zigzag', { mode: 'strip', size: 1, spacing: 0 }]],
  }),
];
