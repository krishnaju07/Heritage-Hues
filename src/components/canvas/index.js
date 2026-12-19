/* Design canvas (docs/ARCHITECTURE.md §14): the Konva studio canvas and its API for the editor and toolbar. */
export { DesignCanvas } from './DesignCanvas.jsx';
export { useCanvasApi, getCanvasApi } from './canvasApi.js';
export { SOURCE_MIME } from './lib/dropPlacement.js';
export { ZOOM_PRESETS, ZOOM_STEPS, zoomPercent } from './lib/viewportMath.js';
