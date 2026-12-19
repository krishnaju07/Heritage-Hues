import {
  Bird,
  Flower2,
  Frame,
  Grid3x3,
  Hexagon,
  ImageUp,
  Leaf,
  Shirt,
  Sparkles,
  Waves,
} from 'lucide-react';

/*
 * Library tabs (docs/ARCHITECTURE.md §15), in display order. `id` is the value
 * kept in editorStore.libraryTab; motif tabs carry their MOTIF_CATEGORIES id.
 */

/**
 * @typedef {object} LibraryTabDef
 * @property {string} id
 * @property {string} label
 * @property {string} title        panel heading
 * @property {string} hint         one line under the heading
 * @property {import('react').ComponentType<any>} icon
 * @property {'garments'|'motifs'|'borders'|'prints'|'textures'|'uploads'} view
 * @property {string} [category]   motif category for motif tabs
 */

/** @type {readonly LibraryTabDef[]} */
export const LIBRARY_TABS = Object.freeze([
  {
    id: 'garments',
    label: 'Garments',
    title: 'Garments',
    hint: 'Choose the silhouette you are designing.',
    icon: Shirt,
    view: 'garments',
  },
  {
    id: 'ajrakh',
    label: 'Ajrakh',
    title: 'Ajrakh',
    hint: 'Resist-printed geometry from Sindh and Kutch: stars, lattices, arches.',
    icon: Sparkles,
    view: 'motifs',
    category: 'ajrakh',
  },
  {
    id: 'kalamkari',
    label: 'Kalamkari',
    title: 'Kalamkari',
    hint: 'Pen-drawn botanicals and storytelling figures from Andhra.',
    icon: Bird,
    view: 'motifs',
    category: 'kalamkari',
  },
  {
    id: 'floral',
    label: 'Floral',
    title: 'Florals',
    hint: 'Marigold, jasmine, rose buta and blooming roundels.',
    icon: Flower2,
    view: 'motifs',
    category: 'floral',
  },
  {
    id: 'paisley',
    label: 'Paisley',
    title: 'Paisley',
    hint: 'Buta, keri and ambi: the mango-leaf in all its forms.',
    icon: Leaf,
    view: 'motifs',
    category: 'paisley',
  },
  {
    id: 'geometric',
    label: 'Geometric',
    title: 'Geometric',
    hint: 'Lattices, stripes, chevrons and dots for grounds and fills.',
    icon: Hexagon,
    view: 'motifs',
    category: 'geometric',
  },
  {
    id: 'borders',
    label: 'Borders',
    title: 'Borders',
    hint: 'Bands for hems, cuffs and necklines. Select a border on the garment to apply.',
    icon: Frame,
    view: 'borders',
  },
  {
    id: 'prints',
    label: 'Prints',
    title: 'Prints',
    hint: 'Complete repeats, including the Print Archive from the collection.',
    icon: Grid3x3,
    view: 'prints',
  },
  {
    id: 'textures',
    label: 'Textures',
    title: 'Fabric',
    hint: 'The cloth underneath: weave, slub and sheen.',
    icon: Waves,
    view: 'textures',
  },
  {
    id: 'uploads',
    label: 'Uploads',
    title: 'Your motifs',
    hint: 'Upload PNG, JPG, WebP or SVG artwork, and find motifs you saved.',
    icon: ImageUp,
    view: 'uploads',
  },
]);

export const LIBRARY_TAB_IDS = Object.freeze(LIBRARY_TABS.map((t) => t.id));

/** Tab definition by id; falls back to the first motif tab for unknown ids. */
export function getLibraryTab(id) {
  return LIBRARY_TABS.find((t) => t.id === id) ?? LIBRARY_TABS[1];
}
