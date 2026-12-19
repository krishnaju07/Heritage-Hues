/* Test fixture standing in for '@/assets/garments' (two small garments). */
const view = (regions, borders) => ({
  silhouette: 'M0 0 L100 0 L100 100 Z',
  regions: regions.map((id) => ({
    id,
    path: 'M0 0 L10 0 L10 10 Z',
    grain: 0,
    warp: { type: 'none' },
    shade: 0,
  })),
  borders: borders.map((id) => ({ id, path: 'M0 0 L10 0', side: 'left', clip: [regions[0]] })),
  folds: [],
  seams: [],
  details: [],
});

export const GARMENTS = [
  {
    id: 'kurta',
    name: 'Kurta',
    category: 'Tops',
    description: 'Straight kurta',
    regions: [
      { id: 'front-body', label: 'Front body', group: 'body' },
      { id: 'back-body', label: 'Back body', group: 'body' },
      { id: 'collar', label: 'Collar', group: 'trims' },
      { id: 'left-sleeve', label: 'Left sleeve', group: 'sleeves' },
    ],
    borders: [
      { id: 'bottom-border', label: 'Hem' },
      { id: 'sleeve-border', label: 'Sleeve' },
    ],
    views: {
      front: view(['front-body', 'collar', 'left-sleeve'], ['bottom-border', 'sleeve-border']),
      back: view(['back-body', 'collar', 'left-sleeve'], ['bottom-border']),
    },
    defaults: {
      palette: ['#70213F', '#e5b96f', 'not-a-colour'],
      regions: {
        'front-body': {
          color: '#70213f',
          prints: [
            {
              source: { kind: 'motif', motifId: 'ajrakh-eight-point-star' },
              repeat: 'grid',
              size: 60,
            },
          ],
        },
        'back-body': { color: '#70213f' },
        collar: { color: '#211c1a', opacity: 0.9 },
      },
      borders: {
        'bottom-border': {
          visible: true,
          width: 48,
          background: '#211c1a',
          layers: [{ source: { kind: 'motif', motifId: 'ajrakh-eight-point-star' }, size: 0.6 }],
        },
      },
      fabric: { textureId: 'silk', intensity: 0.4 },
    },
  },
  {
    id: 'shirt',
    name: 'Shirt',
    category: 'Tops',
    description: 'Classic shirt',
    regions: [
      { id: 'front-body', label: 'Front body', group: 'body' },
      { id: 'yoke', label: 'Yoke', group: 'body' },
    ],
    borders: [{ id: 'hem-border', label: 'Hem' }],
    views: { front: view(['front-body'], ['hem-border']), back: view(['yoke'], ['hem-border']) },
    defaults: {
      palette: ['#233c62'],
      regions: { 'front-body': { color: '#233c62' } },
      borders: {},
    },
  },
];

export const GARMENT_IDS = GARMENTS.map((g) => g.id);

// Deliberately a plain-object map so hostile ids such as 'constructor' are a real test.
const BY_ID = {};
for (const garment of GARMENTS) BY_ID[garment.id] = garment;

export function getGarment(id) {
  return BY_ID[id] ?? null;
}
