/*
 * Fabric texture definitions (docs/ARCHITECTURE.md §7.3): inputs for the procedural texture
 * generator in engine/fabric. Pitch is thread spacing in garment units; sheen.angle is the
 * direction of the highlight band in degrees. Pure data.
 */
import { deepFreeze } from '../motifs/_build/motif.js';

/**
 * @typedef {object} TextureParams
 * @property {'plain'|'twill'|'satin'|'basket'|'pile'|'sheer'|'jacquard'|'denim'} weave
 * @property {number} pitch          thread spacing in garment units (1.5 … 8)
 * @property {number} slub           0…1 irregular thick threads (khadi, linen)
 * @property {number} noise          0…1 fibre noise
 * @property {number} contrast       0…1 weave visibility
 * @property {{ strength: number, angle: number, width: number }} sheen   0…1, degrees, 0…1
 * @property {boolean} sheer         lets the stage show through slightly
 * @property {number} [figureScale]  jacquard/brocade figure size in garment units
 */
/** @typedef {{ id: string, name: string, description: string, params: TextureParams }} TextureDef */

/** @type {ReadonlyArray<TextureDef>} */
export const TEXTURES = deepFreeze([
  {
    id: 'silk',
    name: 'Silk',
    description: 'Fine filament satin with a liquid highlight that travels across folds.',
    params: { weave: 'satin', pitch: 1.6, slub: 0.04, noise: 0.12, contrast: 0.18, sheen: { strength: 0.72, angle: 24, width: 0.42 }, sheer: false },
  },
  {
    id: 'cotton',
    name: 'Cotton',
    description: 'Even plain weave with a soft matte hand: the everyday ground of block printing.',
    params: { weave: 'plain', pitch: 2.4, slub: 0.12, noise: 0.3, contrast: 0.34, sheen: { strength: 0.08, angle: 0, width: 0.6 }, sheer: false },
  },
  {
    id: 'linen',
    name: 'Linen',
    description: 'Crisp flax with visible slubs and a dry, slightly lustrous surface.',
    params: { weave: 'plain', pitch: 3.2, slub: 0.55, noise: 0.45, contrast: 0.46, sheen: { strength: 0.12, angle: 10, width: 0.5 }, sheer: false },
  },
  {
    id: 'khadi',
    name: 'Khadi',
    description: 'Hand-spun, hand-woven cotton: an open, uneven basket of thick and thin threads.',
    params: { weave: 'basket', pitch: 4.2, slub: 0.85, noise: 0.6, contrast: 0.56, sheen: { strength: 0.04, angle: 0, width: 0.6 }, sheer: false },
  },
  {
    id: 'wool',
    name: 'Wool',
    description: 'Fine suiting twill with a fuzzy fibre halo and almost no shine.',
    params: { weave: 'twill', pitch: 3.6, slub: 0.22, noise: 0.72, contrast: 0.4, sheen: { strength: 0.06, angle: 45, width: 0.7 }, sheer: false },
  },
  {
    id: 'velvet',
    name: 'Velvet',
    description: 'Dense cut pile that darkens in the folds and glows where the nap catches light.',
    params: { weave: 'pile', pitch: 1.5, slub: 0, noise: 0.55, contrast: 0.2, sheen: { strength: 0.85, angle: 120, width: 0.3 }, sheer: false },
  },
  {
    id: 'chanderi',
    name: 'Chanderi',
    description: 'Gossamer silk-cotton from Madhya Pradesh: light, slightly sheer, with a pearly sheen.',
    params: { weave: 'sheer', pitch: 2, slub: 0.1, noise: 0.18, contrast: 0.3, sheen: { strength: 0.45, angle: 20, width: 0.5 }, sheer: true },
  },
  {
    id: 'brocade',
    name: 'Brocade',
    description: 'Jacquard-woven silk with a raised self-figure and metallic lustre.',
    params: { weave: 'jacquard', pitch: 1.8, slub: 0.05, noise: 0.2, contrast: 0.5, sheen: { strength: 0.6, angle: 30, width: 0.4 }, sheer: false, figureScale: 48 },
  },
  {
    id: 'denim',
    name: 'Denim',
    description: 'Steep right-hand twill with slubby warp threads and a matte, rugged face.',
    params: { weave: 'denim', pitch: 2.8, slub: 0.35, noise: 0.5, contrast: 0.64, sheen: { strength: 0.05, angle: 0, width: 0.6 }, sheer: false },
  },
  {
    id: 'organza',
    name: 'Organza',
    description: 'Crisp, transparent silk gauze that lets the stage show through.',
    params: { weave: 'sheer', pitch: 1.5, slub: 0, noise: 0.08, contrast: 0.24, sheen: { strength: 0.55, angle: 35, width: 0.35 }, sheer: true },
  },
]);

export const TEXTURE_IDS = Object.freeze(TEXTURES.map((t) => t.id));

const BY_ID = new Map(TEXTURES.map((t) => [t.id, t]));

/** @param {string} id  @returns {TextureDef | null} */
export function getTexture(id) {
  return (typeof id === 'string' && BY_ID.get(id)) || null;
}
