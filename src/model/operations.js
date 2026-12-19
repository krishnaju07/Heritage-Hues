/*
 * Pure, immutable document operations (ARCHITECTURE §9). Signature:
 * `operation(project, ...args) → project`; the same reference is returned for
 * a no-op, so the store records history only for real changes.
 */
export {
  renameProject,
  setProjectCollection,
  updateLook,
  updateFabric,
  updateRealism,
  updateStage,
  setPalette,
  addPaletteColor,
  updatePaletteColor,
  removePaletteColor,
  changeGarment,
  resetDesign,
} from './ops/project.js';
export {
  updateRegion,
  setRegionVisible,
  resetRegion,
  copyRegionStyle,
  pasteRegionStyle,
  applyPrintPreset,
  addPrintLayer,
  updatePrintLayer,
  removePrintLayer,
  duplicatePrintLayer,
  movePrintLayer,
} from './ops/regions.js';
export {
  updateBorder,
  setBorderVisible,
  updateBorderLine,
  resetBorder,
  copyBorderStyle,
  pasteBorderStyle,
  applyBorderPreset,
  addBorderLayer,
  updateBorderLayer,
  removeBorderLayer,
  duplicateBorderLayer,
  moveBorderLayer,
} from './ops/borders.js';
export {
  addMotif,
  updateMotif,
  updateMotifs,
  updateMotifsBatch,
  moveMotifsBy,
  removeMotifs,
  flipMotifs,
  setMotifsLocked,
  setMotifsVisible,
  duplicateMotifs,
  copyMotifs,
  pasteMotifs,
} from './ops/motifs.js';
export {
  reorderMotifs,
  moveMotifToIndex,
  groupMotifs,
  ungroupMotifs,
  alignMotifs,
  distributeMotifs,
} from './ops/arrange.js';
export { removeAssetUsage } from './ops/assets.js';
