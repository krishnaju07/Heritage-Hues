/* Test fixture standing in for '@/assets/motifs'. */
const shape = { d: 'M0 0 L10 0 L10 10 Z', fill: 'primary' };
const colors = { primary: '#c9a15a', secondary: '#6b1e2e', accent: '#2f6b4f', ink: '#211c1a' };

export const MOTIFS = [
  {
    id: 'ajrakh-eight-point-star',
    name: 'Eight-point star',
    category: 'ajrakh',
    tags: ['star'],
    size: [100, 100],
    shapes: [shape],
    defaultColors: colors,
  },
  {
    id: 'kalamkari-peacock',
    name: 'Peacock',
    category: 'kalamkari',
    tags: ['bird'],
    size: [120, 80],
    shapes: [shape],
    defaultColors: colors,
  },
  {
    id: 'paisley-buta',
    name: 'Buta',
    category: 'paisley',
    tags: ['buta'],
    size: [60, 100],
    shapes: [shape],
    defaultColors: colors,
  },
];

export const MOTIF_IDS = MOTIFS.map((m) => m.id);

const BY_ID = {};
for (const motif of MOTIFS) BY_ID[motif.id] = motif;

export function getMotif(id) {
  return BY_ID[id] ?? null;
}

export function motifsByCategory(categoryId) {
  return MOTIFS.filter((m) => m.category === categoryId);
}
