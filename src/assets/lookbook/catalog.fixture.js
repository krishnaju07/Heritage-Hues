/*
 * Test fixture standing in for the catalogue barrels ('@/assets/garments', '/motifs',
 * '/borders', '/prints', '/textures'), built only from the contract id lists. Lets the
 * remix designs be validated by the real model code against exactly what
 * docs/ARCHITECTURE.md promises, independent of how far the other modules have got.
 */
import {
  CONTRACT_ARCHIVE_PRESET_IDS,
  CONTRACT_BORDER_PRESET_IDS,
  CONTRACT_GARMENTS,
  CONTRACT_MOTIF_IDS,
  CONTRACT_TEXTURE_IDS,
} from './contract.fixture.js';

const SQUARE = 'M0 0 L10 0 L10 10 L0 10 Z';
const COLORS = { primary: '#c9a15a', secondary: '#6b1e2e', accent: '#2f6b4f', ink: '#211c1a' };
const lookup = (list) => {
  const byId = new Map(list.map((entry) => [entry.id, entry]));
  return (id) => (typeof id === 'string' ? (byId.get(id) ?? null) : null);
};

const view = (regionIds, borderIds) => ({
  silhouette: SQUARE,
  regions: regionIds.map((id) => ({
    id,
    path: SQUARE,
    grain: 0,
    warp: { type: 'none' },
    shade: 0,
  })),
  borders: borderIds.map((id) => ({ id, path: 'M0 0 L10 0', side: 'left', clip: [regionIds[0]] })),
  folds: [],
  seams: [],
  details: [],
});

export const GARMENTS = Object.entries(CONTRACT_GARMENTS).map(([id, { regions, borders }]) => ({
  id,
  name: id,
  category: 'Tops',
  description: id,
  regions: regions.map((regionId) => ({ id: regionId, label: regionId, group: 'body' })),
  borders: borders.map((slotId) => ({ id: slotId, label: slotId })),
  views: { front: view(regions, borders), back: view(regions, borders) },
  defaults: { palette: ['#efe7da'], regions: {}, borders: {} },
}));
export const GARMENT_IDS = GARMENTS.map((g) => g.id);
export const getGarment = lookup(GARMENTS);

export const MOTIFS = CONTRACT_MOTIF_IDS.map((id) => ({
  id,
  name: id,
  category: id.split('-')[0],
  tags: [],
  size: [100, 100],
  shapes: [{ d: SQUARE, fill: 'primary' }],
  defaultColors: COLORS,
}));
export const MOTIF_IDS = MOTIFS.map((m) => m.id);
export const getMotif = lookup(MOTIFS);
export const motifsByCategory = (category) => MOTIFS.filter((m) => m.category === category);

export const BORDER_PRESETS = CONTRACT_BORDER_PRESET_IDS.map((id) => ({
  id,
  name: id,
  family: 'classic',
  description: id,
  style: { width: 40, background: null, opacity: 1, layers: [], presetId: null },
}));
export const getBorderPreset = lookup(BORDER_PRESETS);

export const PRINT_PRESETS = CONTRACT_ARCHIVE_PRESET_IDS.map((id) => ({
  id,
  name: id,
  family: 'archive',
  archiveNumber: id.slice(-2),
  description: id,
  color: '#efe7da',
  prints: [],
}));
export const getPrintPreset = lookup(PRINT_PRESETS);

export const TEXTURES = CONTRACT_TEXTURE_IDS.map((id) => ({
  id,
  name: id,
  description: id,
  params: {},
}));
export const getTexture = lookup(TEXTURES);
