/*
 * Test fixture: the id lists docs/ARCHITECTURE.md fixes as the contract between modules
 * (§5.1 garments, regions and border slots; §6 required motif ids; §7.1 required border
 * presets; §7.2 archive print presets; §7.3 textures). Tests check the remix designs against
 * these so the lookbook never depends on ids another module might not ship.
 */

/** §5.1 — garment id → { regions, borders }. */
export const CONTRACT_GARMENTS = {
  saree: {
    regions: ['body', 'pleats', 'pallu', 'blouse', 'blouse-sleeves'],
    borders: ['top-border', 'bottom-border', 'side-border', 'pallu-border'],
  },
  kurta: {
    regions: [
      'front-body',
      'back-body',
      'neckline',
      'collar',
      'left-sleeve',
      'right-sleeve',
      'cuffs',
      'placket',
    ],
    borders: ['bottom-border', 'neckline-border', 'sleeve-border', 'placket-border'],
  },
  lehenga: {
    regions: ['skirt', 'kali-panels', 'waistband', 'choli', 'choli-sleeves'],
    borders: ['hem-border', 'waist-border', 'sleeve-border', 'kali-border'],
  },
  blouse: {
    regions: ['front', 'back', 'left-sleeve', 'right-sleeve', 'cape'],
    borders: ['neckline-border', 'sleeve-border', 'hem-border', 'cape-border'],
  },
  'maxi-dress': {
    regions: ['bodice', 'yoke', 'skirt', 'left-sleeve', 'right-sleeve', 'cuffs', 'belt'],
    borders: ['hem-border', 'yoke-border', 'cuff-border', 'slit-border'],
  },
  jacket: {
    regions: ['front-left', 'front-right', 'back-body', 'collar', 'left-sleeve', 'right-sleeve'],
    borders: ['front-edge-border', 'hem-border', 'cuff-border', 'collar-border'],
  },
  blazer: {
    regions: [
      'front-body',
      'back-body',
      'lapels',
      'collar',
      'left-sleeve',
      'right-sleeve',
      'pockets',
    ],
    borders: ['lapel-border', 'hem-border', 'cuff-border', 'pocket-border'],
  },
  shirt: {
    regions: [
      'front-body',
      'back-body',
      'yoke',
      'collar',
      'placket',
      'left-sleeve',
      'right-sleeve',
      'cuffs',
      'pocket',
    ],
    borders: ['placket-border', 'hem-border', 'cuff-border', 'collar-border'],
  },
  dupatta: { regions: ['field', 'end-panels'], borders: ['long-borders', 'end-borders'] },
  jumpsuit: {
    regions: ['bodice', 'waistband', 'trousers', 'left-sleeve', 'right-sleeve'],
    borders: ['neckline-border', 'waist-border', 'hem-border', 'sleeve-border'],
  },
};

/** §6 — required motif ids. */
export const CONTRACT_MOTIF_IDS = [
  'ajrakh-eight-point-star',
  'ajrakh-rosette',
  'ajrakh-jaal-lattice',
  'ajrakh-mihrab',
  'ajrakh-chevron',
  'ajrakh-trefoil',
  'ajrakh-carnation-roundel',
  'ajrakh-star-in-square',
  'ajrakh-dot-grid',
  'ajrakh-kangura',
  'ajrakh-quatrefoil',
  'ajrakh-hexagram',
  'kalamkari-lotus',
  'kalamkari-tree-of-life',
  'kalamkari-peacock',
  'kalamkari-parrot',
  'kalamkari-flowering-vine',
  'kalamkari-mango-leaf',
  'kalamkari-bird-on-branch',
  'kalamkari-lotus-pond',
  'kalamkari-tendril-scroll',
  'kalamkari-bud-spray',
  'kalamkari-kalash',
  'kalamkari-elephant',
  'floral-marigold',
  'floral-rose-buta',
  'floral-jasmine-spray',
  'floral-lily',
  'floral-daisy-medallion',
  'floral-hibiscus',
  'floral-leaf-sprig',
  'floral-bloom-roundel',
  'paisley-buta',
  'paisley-keri',
  'paisley-ambi',
  'paisley-twin',
  'paisley-vine',
  'paisley-feather',
  'paisley-mughal',
  'paisley-droplet',
  'geometric-diamond-lattice',
  'geometric-chevron-stripe',
  'geometric-dot',
  'geometric-ogee',
  'geometric-hexagon',
  'geometric-stripe',
  'geometric-checker',
  'geometric-zigzag',
];

/** §7.1 — required border preset ids. */
export const CONTRACT_BORDER_PRESET_IDS = [
  'ajrakh-kangura-border',
  'ajrakh-star-band',
  'ajrakh-chevron-band',
  'kalamkari-vine-border',
  'kalamkari-lotus-border',
  'kalamkari-paisley-border',
  'classic-zari-line',
  'classic-temple',
];

/** §7.2 — "Print Archive 01–10" preset ids. */
export const CONTRACT_ARCHIVE_PRESET_IDS = Array.from(
  { length: 10 },
  (_, i) => `archive-${String(i + 1).padStart(2, '0')}`,
);

/** §7.3 — fabric texture ids. */
export const CONTRACT_TEXTURE_IDS = [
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
