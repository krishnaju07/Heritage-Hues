/*
 * Test fixture (not shipped): a two-piece garment and a project that uses
 * every layer — a region print, a plain region, a border, a placed motif,
 * folds, seams and details.
 */
export const fixtureGarment = Object.freeze({
  id: 'fixture-top',
  name: 'Fixture top',
  category: 'Tops',
  regions: [
    { id: 'body', label: 'Body', group: 'body' },
    { id: 'sleeve', label: 'Sleeve', group: 'sleeves' },
  ],
  borders: [{ id: 'hem', label: 'Hem' }],
  views: {
    front: {
      silhouette: 'M100 100 L560 100 L560 700 L100 700 Z',
      regions: [
        { id: 'body', path: 'M100 100 L500 100 L500 700 L100 700 Z', grain: 0, warp: { type: 'none' }, shade: 0 },
        { id: 'sleeve', path: 'M400 150 L560 150 L560 500 L400 500 Z', grain: 10, warp: { type: 'none' }, shade: 0.2 },
      ],
      borders: [{ id: 'hem', path: 'M100 670 L500 670', side: 'center', clip: ['body'] }],
      folds: [{ path: 'M300 200 L300 650', kind: 'valley', strength: 0.6, width: 30 }],
      seams: ['M100 400 L500 400'],
      details: [
        { kind: 'button', x: 300, y: 300, r: 8 },
        { kind: 'line', path: 'M300 120 L300 300' },
      ],
    },
    back: {
      silhouette: 'M100 100 L500 100 L500 700 L100 700 Z',
      regions: [{ id: 'body', path: 'M100 100 L500 100 L500 700 L100 700 Z', grain: 0, warp: { type: 'none' }, shade: 0 }],
      borders: [],
      folds: [],
      seams: [],
      details: [],
    },
  },
  defaults: { palette: [], regions: {}, borders: {} },
});

export const PRINT_SOURCE = Object.freeze({ kind: 'motif', motifId: 'fixture-print' });
export const MOTIF_SOURCE = Object.freeze({ kind: 'motif', motifId: 'fixture-motif' });

/** A project for the fixture garment; overrides are shallow-merged. */
export function fixtureProject(overrides = {}) {
  return {
    id: 'prj_fixture01',
    name: 'Fixture look',
    garmentId: 'fixture-top',
    palette: ['#7a2030', '#c9a15a'],
    regions: {
      body: {
        visible: true,
        color: '#7a2030',
        opacity: 1,
        prints: [{ id: 'lyr_print01', visible: true, source: PRINT_SOURCE, colors: {}, repeat: 'grid', size: 60, opacity: 1, blend: 'source-over' }],
      },
      sleeve: { visible: true, color: '#c9a15a', opacity: 1, prints: [] },
    },
    borders: { hem: { visible: true, width: 30, background: '#c9a15a', opacity: 1, lines: {}, layers: [] } },
    motifs: {
      front: [
        { id: 'mtf_motif01', name: 'Star', source: MOTIF_SOURCE, colors: {}, x: 300, y: 300, width: 100, height: 100, rotation: 15, flipX: true, flipY: false, opacity: 0.8, blend: 'multiply', locked: false, visible: true, groupId: null, clip: 'garment' },
      ],
      back: [],
    },
    fabric: { textureId: 'cotton', intensity: 0.5 },
    realism: { folds: 0.7, shadows: 0.65, sheen: 0.35 },
    stage: { background: 'ivory', color: null, shadow: true },
    look: { description: '', fabric: '', details: '', season: null, notes: '' },
    ...overrides,
  };
}

/** Stand-in decoded images (anything with a size can be "drawn" by the mock canvas). */
export const printImage = Object.freeze({ width: 64, height: 64, label: 'print-image' });
export const motifImage = Object.freeze({ width: 80, height: 80, label: 'motif-image' });
