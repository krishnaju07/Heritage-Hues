/* Ajrakh geometric borders: indigo and madder bands edged with black and ivory resist lines. */
import { borderPreset, edgeLine } from './_layer.js';

const INDIGO = '#1f2c55';
const MADDER = '#a3262a';
const IVORY = '#f3ead8';
const BLACK = '#1a1512';
const DYED = { primary: MADDER, secondary: INDIGO, accent: IVORY, ink: BLACK };
const ON_INDIGO = { primary: MADDER, secondary: IVORY, accent: IVORY, ink: BLACK };
const ON_MADDER = { primary: INDIGO, secondary: MADDER, accent: IVORY, ink: BLACK };
const IVORY_DOTS = { primary: IVORY, secondary: IVORY, accent: IVORY, ink: IVORY };

export const AJRAKH_BORDERS = [
  borderPreset({
    id: 'ajrakh-kangura-border',
    name: 'Kangura battlement',
    family: 'ajrakh',
    description: 'Terraced merlons in ivory and madder on indigo, with a resist-dot row along the edge.',
    width: 72,
    background: INDIGO,
    outer: edgeLine(IVORY, 2, 3),
    inner: edgeLine(IVORY, 1.5, 3),
    layers: [
      ['ajrakh-kangura', { mode: 'strip', size: 0.86, spacing: 0, offset: -0.05, colors: ON_INDIGO }],
      ['geometric-dot', { size: 0.1, spacing: 7, offset: 0.4, colors: IVORY_DOTS }],
    ],
  }),
  borderPreset({
    id: 'ajrakh-star-band',
    name: 'Star band',
    family: 'ajrakh',
    description: 'A procession of eight-point stars on madder between two rows of resist dots.',
    width: 68,
    background: MADDER,
    outer: edgeLine(BLACK, 3, 2),
    inner: edgeLine(BLACK, 3, 2),
    layers: [
      ['ajrakh-eight-point-star', { size: 0.74, spacing: 8, colors: ON_MADDER }],
      ['geometric-dot', { size: 0.1, spacing: 6, offset: -0.42, colors: IVORY_DOTS }],
      ['geometric-dot', { size: 0.1, spacing: 6, offset: 0.42, colors: IVORY_DOTS }],
    ],
  }),
  borderPreset({
    id: 'ajrakh-chevron-band',
    name: 'Lehar chevron band',
    family: 'ajrakh',
    description: 'Madder and indigo chevrons cut as one continuous strip, outlined in black.',
    width: 56,
    background: IVORY,
    outer: edgeLine(BLACK, 2.5, 0),
    inner: edgeLine(BLACK, 2.5, 0),
    layers: [['ajrakh-chevron', { mode: 'strip', size: 1, spacing: 0, colors: DYED }]],
  }),
  borderPreset({
    id: 'ajrakh-trefoil-band',
    name: 'Trefoil band',
    family: 'ajrakh',
    description: 'Mohenjo-daro trefoils in madder spaced along an indigo ground.',
    width: 64,
    background: INDIGO,
    outer: edgeLine(IVORY, 1.5, 3),
    inner: edgeLine(IVORY, 1.5, 3),
    layers: [
      ['ajrakh-trefoil', { size: 0.72, spacing: 14, colors: { ...DYED, secondary: INDIGO } }],
      ['ajrakh-dot-grid', { size: 0.3, spacing: 30, offset: 0.33, colors: { primary: IVORY, secondary: IVORY, accent: MADDER, ink: BLACK } }],
    ],
  }),
  borderPreset({
    id: 'ajrakh-rosette-band',
    name: 'Rosette band',
    family: 'ajrakh',
    description: 'Scalloped rosettes shoulder to shoulder on ivory, framed by madder lines.',
    width: 70,
    background: IVORY,
    outer: edgeLine(MADDER, 4, 2),
    inner: edgeLine(MADDER, 2, 2),
    layers: [['ajrakh-rosette', { size: 0.8, spacing: 6, colors: DYED }]],
  }),
  borderPreset({
    id: 'ajrakh-jaal-band',
    name: 'Jaal band',
    family: 'ajrakh',
    description: 'A strip of the jaal lattice, stars and crossings, as a wide hem border.',
    width: 96,
    background: INDIGO,
    outer: edgeLine(BLACK, 3, 0),
    inner: edgeLine(BLACK, 3, 0),
    layers: [['ajrakh-jaal-lattice', { mode: 'strip', size: 1, spacing: 0, colors: { ...DYED, secondary: MADDER } }]],
  }),
  borderPreset({
    id: 'ajrakh-quatrefoil-band',
    name: 'Quatrefoil band',
    family: 'ajrakh',
    description: 'Four-lobed medallions alternating with resist dots on madder.',
    width: 64,
    background: MADDER,
    outer: edgeLine(IVORY, 1.5, 3),
    inner: edgeLine(IVORY, 1.5, 3),
    layers: [
      ['ajrakh-quatrefoil', { size: 0.78, spacing: 12, colors: ON_MADDER }],
      ['geometric-dot', { size: 0.1, spacing: 8, offset: -0.42, colors: IVORY_DOTS }],
    ],
  }),
  borderPreset({
    id: 'ajrakh-hexagram-band',
    name: 'Hexagram band',
    family: 'ajrakh',
    description: 'Six-point stars on iron black with madder fields and ivory resist.',
    width: 60,
    background: BLACK,
    outer: edgeLine(MADDER, 2, 2),
    inner: edgeLine(MADDER, 2, 2),
    layers: [['ajrakh-hexagram', { size: 0.8, spacing: 10, colors: DYED }]],
  }),
  borderPreset({
    id: 'ajrakh-mihrab-arcade',
    name: 'Mihrab arcade',
    family: 'ajrakh',
    description: 'A row of prayer-niche arches for pallu ends and end panels.',
    width: 120,
    background: IVORY,
    outer: edgeLine(BLACK, 3, 2),
    inner: edgeLine(MADDER, 2, 3),
    layers: [['ajrakh-mihrab', { size: 0.9, spacing: 4, colors: DYED }]],
  }),
  borderPreset({
    id: 'ajrakh-star-tile-band',
    name: 'Star and cross band',
    family: 'ajrakh',
    description: 'The multicolour star tile of Print Archive 06 as a continuous strip.',
    width: 72,
    background: '#f4cb73',
    outer: edgeLine('#d8243a', 3, 0),
    inner: edgeLine('#d8243a', 3, 0),
    layers: [['ajrakh-star-tile', { mode: 'strip', size: 1, spacing: 0, colors: { primary: '#b8216e', secondary: '#4a8ac0', accent: '#e0263a', ink: '#f6d86a' } }]],
  }),
];
