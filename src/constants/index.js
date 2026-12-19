/*
 * Shared enums and limits (docs/ARCHITECTURE.md §4). Every module that
 * validates or renders a design reads its bounds from here, so UI sliders,
 * validation and the engine never disagree.
 */

/** Garment design space. All garment paths and design coordinates use these units. */
export const ARTBOARD = Object.freeze({ width: 1200, height: 1500 });

export const VIEWS = Object.freeze(['front', 'back']);

export const REPEAT_TYPES = Object.freeze([
  { id: 'grid', label: 'Grid', tiling: true },
  { id: 'half-drop', label: 'Half-drop', tiling: true },
  { id: 'brick', label: 'Brick', tiling: true },
  { id: 'diamond', label: 'Diamond', tiling: true },
  { id: 'mirror', label: 'Mirror', tiling: true },
  { id: 'radial', label: 'Radial', tiling: false },
  { id: 'single', label: 'Single placement', tiling: false },
  { id: 'scatter', label: 'Random scatter', tiling: false },
]);
export const REPEAT_IDS = Object.freeze(REPEAT_TYPES.map((r) => r.id));

/** Canvas 2D globalCompositeOperation values exposed as blend modes. */
export const BLEND_MODES = Object.freeze([
  { id: 'source-over', label: 'Normal' },
  { id: 'multiply', label: 'Multiply' },
  { id: 'screen', label: 'Screen' },
  { id: 'overlay', label: 'Overlay' },
  { id: 'soft-light', label: 'Soft light' },
  { id: 'hard-light', label: 'Hard light' },
  { id: 'darken', label: 'Darken' },
  { id: 'lighten', label: 'Lighten' },
  { id: 'color-burn', label: 'Colour burn' },
  { id: 'luminosity', label: 'Luminosity' },
]);
export const BLEND_IDS = Object.freeze(BLEND_MODES.map((b) => b.id));

/** Colour slots every library motif exposes for recolouring. */
export const COLOR_SLOTS = Object.freeze(['primary', 'secondary', 'accent', 'ink']);

export const MOTIF_CATEGORIES = Object.freeze([
  { id: 'ajrakh', label: 'Ajrakh' },
  { id: 'kalamkari', label: 'Kalamkari' },
  { id: 'floral', label: 'Floral' },
  { id: 'paisley', label: 'Paisley' },
  { id: 'geometric', label: 'Geometric' },
]);

export const BORDER_ARRANGEMENTS = Object.freeze([
  { id: 'repeat', label: 'Repeat' },
  { id: 'alternate', label: 'Alternate' },
  { id: 'mirror', label: 'Mirror rows' },
]);

export const SEASONS = Object.freeze([
  { id: 'spring-summer', label: 'Spring / Summer' },
  { id: 'autumn-winter', label: 'Autumn / Winter' },
  { id: 'festive', label: 'Festive / Occasionwear' },
  { id: 'resort', label: 'Resort' },
  { id: 'bridal', label: 'Bridal' },
]);
export const SEASON_IDS = Object.freeze(SEASONS.map((s) => s.id));

/** Numeric bounds: { min, max, step, default }. Units are garment units unless noted. */
export const LIMITS = Object.freeze({
  printSize: { min: 12, max: 600, step: 1, default: 72 },
  printSpacing: { min: 0, max: 1200, step: 1, default: 16 },
  printRotation: { min: -180, max: 180, step: 1, default: 0 },
  printAngle: { min: -90, max: 90, step: 1, default: 0 },
  printOffset: { min: -600, max: 600, step: 1, default: 0 },
  scatterDensity: { min: 0.05, max: 1, step: 0.01, default: 0.45 },
  scatterJitter: { min: 0, max: 1, step: 0.01, default: 0.6 },
  radialCount: { min: 3, max: 36, step: 1, default: 12 },
  radialRings: { min: 1, max: 8, step: 1, default: 3 },
  opacity: { min: 0, max: 1, step: 0.01, default: 1 },
  regionOpacity: { min: 0.15, max: 1, step: 0.01, default: 1 },
  borderWidth: { min: 6, max: 240, step: 1, default: 56 },
  borderLineWidth: { min: 0.5, max: 24, step: 0.5, default: 3 },
  borderLineInset: { min: 0, max: 60, step: 0.5, default: 4 },
  borderMotifSize: { min: 0.05, max: 1.4, step: 0.01, default: 0.7 },
  borderMotifSpacing: { min: 0, max: 300, step: 1, default: 14 },
  borderMotifOffset: { min: -0.5, max: 0.5, step: 0.01, default: 0 },
  motifSize: { min: 8, max: 1200, step: 1, default: 160 },
  realism: { min: 0, max: 1, step: 0.01, default: 0.7 },
  textureIntensity: { min: 0, max: 1, step: 0.01, default: 0.5 },
  exportScale: { min: 1, max: 4, step: 1, default: 2 },
  tilePixels: { min: 256, max: 4096, step: 64, default: 1024 },
});

/** Structural caps (validation + UI). */
export const CAPS = Object.freeze({
  printLayersPerRegion: 4,
  borderLayers: 4,
  motifsPerView: 200,
  projectNameLength: 80,
  descriptionLength: 1200,
  fieldLength: 160,
  paletteSize: 12,
  collectionLooks: 60,
  historyDepth: 120,
  uploadBytes: 10 * 1024 * 1024,
  uploadPixels: 40_000_000,
  uploadMaxSide: 4096,
  storedRasterMaxSide: 2400,
  maxExportPixels: 40_000_000,
});

export const UPLOAD_TYPES = Object.freeze({
  'image/png': 'raster',
  'image/jpeg': 'raster',
  'image/webp': 'raster',
  'image/svg+xml': 'vector',
});

export const EXPORT_TARGETS = Object.freeze([
  { id: 'canvas', label: 'Full canvas', description: 'Garment on its stage, as seen in the studio.' },
  { id: 'garment', label: 'Garment only', description: 'Trimmed to the garment on a transparent background.' },
  { id: 'pattern-tile', label: 'Pattern tile', description: 'A seamless repeat tile of a region print.' },
  { id: 'border', label: 'Border artwork', description: 'A straight strip of a border design.' },
  { id: 'motif', label: 'Motif', description: 'A single motif on a transparent background.' },
  { id: 'presentation', label: 'Collection presentation', description: 'Editorial look sheets for a collection.' },
]);

export const FABRIC_DEFAULT = Object.freeze({ textureId: 'cotton', intensity: 0.5 });
export const REALISM_DEFAULT = Object.freeze({ folds: 0.7, shadows: 0.65, sheen: 0.35 });
export const STAGE_BACKGROUNDS = Object.freeze([
  { id: 'ivory', label: 'Ivory', color: '#f7f3ec' },
  { id: 'stone', label: 'Stone', color: '#d9d0c3' },
  { id: 'sand', label: 'Sand', color: '#e9d9bf' },
  { id: 'charcoal', label: 'Charcoal', color: '#24201c' },
  { id: 'transparent', label: 'Transparent', color: null },
]);

export const STORAGE_KEYS = Object.freeze({
  theme: 'hues:theme',
  recentGarment: 'hues:recent-garment',
  onboarding: 'hues:onboarding-seen',
  libraryRecent: 'hues:library-recent',
  recentColors: 'hues:recent-colors',
});

export const SCHEMA_VERSION = 1;
