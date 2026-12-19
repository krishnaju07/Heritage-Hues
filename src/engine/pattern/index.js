/* Pattern public API (docs/ARCHITECTURE.md §8.4). */
export { computeTile } from './tile.js';
export { placeInBounds } from './place.js';
export { renderTile, clearTileCache, MAX_TILE_PIXELS } from './renderTile.js';
export { paintPrintLayer } from './paint.js';
export { exportTile, squareRepeatCounts } from './exportTile.js';
export { drawPlacements } from './draw.js';
export { normalizePrintLayer, isTilingRepeat, motifBox } from './layer.js';
export { flareSourcePoint, pleatSourceOffset, clearWarpCache, PLEAT_WIDTH, MAX_WARP_PIXELS } from './warp.js';
export { releaseScratch } from './scratch.js';
