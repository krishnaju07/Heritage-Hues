/* Test fixture standing in for '@/assets/prints'. */
export const PRINT_PRESETS = [
  {
    id: 'archive-01',
    name: 'Coral medallion lattice',
    family: 'archive',
    archiveNumber: '01',
    description: 'Coral ground with medallions.',
    color: '#D8735A',
    prints: [
      {
        source: { kind: 'motif', motifId: 'ajrakh-eight-point-star' },
        repeat: 'diamond',
        size: 90,
        colors: { primary: '#f4efe6' },
      },
      { source: { kind: 'motif', motifId: 'paisley-buta' }, repeat: 'scatter', size: 30 },
      { source: { kind: 'motif', motifId: 'missing-motif' }, repeat: 'grid' },
    ],
  },
];

const BY_ID = {};
for (const preset of PRINT_PRESETS) BY_ID[preset.id] = preset;

export function getPrintPreset(id) {
  return BY_ID[id] ?? null;
}
