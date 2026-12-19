/* Model (ARCHITECTURE §9): factories, pure operations, validation, selectors. */
export {
  createProject,
  createRegionStyle,
  createPrintLayer,
  createBorderStyle,
  createBorderLayer,
  createBorderLine,
  createMotifInstance,
  createCollection,
  createSavedMotif,
  createDefaultRegionStyle,
  createDefaultBorderStyle,
  createDefaultRegions,
  createDefaultBorders,
  createDefaultDesign,
  defaultLookMeta,
  defaultProjectName,
} from './factories.js';
export {
  createOriginalProject,
  applyDesign,
  createProjectFromDesign,
  createProjectFromSampleLook,
} from './design.js';
export * as operations from './operations.js';
export * from './operations.js';
export { removeMissingAssets } from './ops/assets.js';
export {
  validateProject,
  validateCollection,
  validateAsset,
  validateSavedMotif,
  validateProjectMeta,
  toProjectMeta,
  isHexColor,
  normalizeHexColor,
} from './validate.js';
export {
  getRegionStyle,
  getBorderStyle,
  getViewMotifs,
  findMotif,
  getPrintLayer,
  getBorderLayer,
  getMotifsByIds,
  expandToGroups,
  canAddMotifs,
  listUsedSources,
  listUsedAssetIds,
} from './selectors.js';
export { normalizeSource, normalizeSlotColors, sourceId } from './normalize/source.js';
export { normalizeColorList, MAX_ASSET_COLORS } from './normalize/library.js';
export { NAME_LENGTH, defaultMotifName } from './normalize/motif.js';
export { DEFAULT_MOTIF_ID, DUPLICATE_OFFSET, LAYER_NAME_LENGTH, MOTIF_BOUNDS } from './defaults.js';
export { isDeepEqual } from './internal/equal.js';
export {
  lookupGarment,
  lookupMotif,
  lookupPrintPreset,
  lookupBorderPreset,
  lookupTexture,
} from './catalog.js';
export { motifBounds } from './ops/arrange.js';
