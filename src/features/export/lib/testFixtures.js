/*
 * Small, contract-shaped project + garment for unit tests of the export option logic.
 * Only imported by *.test.js files.
 */

/** A two-view garment with three regions and two border slots. */
export function makeGarment() {
  return {
    id: 'kurta',
    name: 'Kurta',
    regions: [
      { id: 'front-body', label: 'Front body', group: 'body' },
      { id: 'back-body', label: 'Back body', group: 'body' },
      { id: 'left-sleeve', label: 'Left sleeve', group: 'sleeves' },
    ],
    borders: [
      { id: 'bottom-border', label: 'Bottom border' },
      { id: 'neckline-border', label: 'Neckline border' },
    ],
    views: {
      front: {
        regions: [{ id: 'front-body' }, { id: 'left-sleeve' }],
        borders: [{ id: 'bottom-border' }, { id: 'neckline-border' }],
      },
      back: {
        regions: [{ id: 'back-body' }, { id: 'left-sleeve' }],
        borders: [{ id: 'bottom-border' }],
      },
    },
  };
}

const layer = (id, motifId, visible = true) => ({ id, visible, source: { kind: 'motif', motifId } });

/** A project with prints on two regions, one drawn border, one empty border and two motifs. */
export function makeProject(overrides = {}) {
  return {
    id: 'prj_test000001',
    name: 'Indigo Kurta',
    garmentId: 'kurta',
    collectionId: null,
    regions: {
      'front-body': { visible: true, color: '#1f2a44', prints: [layer('lyr_a', 'ajrakh-rosette'), layer('lyr_b', 'paisley-buta', false)] },
      'back-body': { visible: true, color: '#1f2a44', prints: [layer('lyr_c', 'ajrakh-rosette')] },
      'left-sleeve': { visible: true, color: '#1f2a44', prints: [] },
    },
    borders: {
      'bottom-border': {
        visible: true,
        width: 60,
        background: '#a8823f',
        lines: { outer: { visible: true }, inner: { visible: false } },
        layers: [],
      },
      'neckline-border': { visible: false, width: 30, background: null, lines: {}, layers: [] },
    },
    motifs: {
      front: [
        { id: 'mtf_one', name: 'Lotus', source: { kind: 'motif', motifId: 'kalamkari-lotus' }, colors: {}, width: 200, height: 100 },
        { id: 'mtf_two', name: 'Peacock', source: { kind: 'motif', motifId: 'kalamkari-peacock' }, colors: {}, width: 120, height: 160 },
      ],
      back: [],
    },
    ...overrides,
  };
}

export const describeSource = (source) => (source?.kind === 'motif' ? source.motifId : 'Upload');

export const LIBRARY_MOTIFS = [
  { id: 'ajrakh-rosette', name: 'Rosette', size: [100, 100] },
  { id: 'paisley-buta', name: 'Buta', size: [60, 100] },
];
