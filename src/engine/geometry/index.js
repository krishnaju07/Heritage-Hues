/* Geometry public API (docs/ARCHITECTURE.md §8.1). */
export { parsePath } from './parse.js';
export { normalizePath } from './normalize.js';
export { arcToCubics } from './arc.js';
export { flattenPath } from './flatten.js';
export { getPathBounds, getPathLength, getPathMeasure, getPointAtLength, samplePath, getCentroid } from './measure.js';
export { offsetPolyline, pointsToPathData, formatNumber } from './offset.js';
export { getPath2D, isPointInPath, isPointInPolygons, resetHitContext } from './path2d.js';
export { IDENTITY, toMatrix, multiply, invert, applyMatrix, toMatrixInit } from './matrix.js';
export { createLruCache } from './lru.js';
