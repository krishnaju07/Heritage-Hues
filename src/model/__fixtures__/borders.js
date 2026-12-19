/* Test fixture standing in for '@/assets/borders'. */
export const BORDER_PRESETS = [
  {
    id: 'ajrakh-kangura-border',
    name: 'Kangura battlement',
    family: 'ajrakh',
    description: 'Stepped battlement band.',
    style: {
      width: 64,
      background: '#1f2a44',
      opacity: 1,
      lines: {
        outer: { visible: true, width: 3, color: '#c9a15a', inset: 4 },
        inner: { visible: false, width: 2, color: '#c9a15a', inset: 6 },
      },
      layers: [
        {
          mode: 'strip',
          source: { kind: 'motif', motifId: 'ajrakh-eight-point-star' },
          size: 0.8,
          spacing: 10,
        },
      ],
      presetId: null,
    },
  },
];

const BY_ID = {};
for (const preset of BORDER_PRESETS) BY_ID[preset.id] = preset;

export function getBorderPreset(id) {
  return BY_ID[id] ?? null;
}
