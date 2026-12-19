/* Border public API (docs/ARCHITECTURE.md §8.5). */
export { buildBorderGeometry, bandOffset, innerSign } from './geometry.js';
export { paintBorder, renderBorderStrip } from './paint.js';
export { computeBorderPlacements, borderMotifBox, borderRun } from './layout.js';
export { normalizeBorderStyle, normalizeBorderLayer } from './style.js';
