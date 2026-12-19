/* Test fixture standing in for '@/assets/textures'. */
const params = {
  weave: 'plain',
  pitch: 3,
  slub: 0,
  noise: 0.2,
  contrast: 0.3,
  sheen: { strength: 0, angle: 0, width: 0 },
  sheer: false,
};

// The ten texture ids fixed by ARCHITECTURE §7.3.
const IDS = [
  'silk',
  'cotton',
  'linen',
  'khadi',
  'wool',
  'velvet',
  'chanderi',
  'brocade',
  'denim',
  'organza',
];
export const TEXTURES = IDS.map((id) => ({ id, name: id, description: id, params }));

const BY_ID = {};
for (const texture of TEXTURES) BY_ID[texture.id] = texture;

export function getTexture(id) {
  return BY_ID[id] ?? null;
}
