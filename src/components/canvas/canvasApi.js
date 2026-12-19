/*
 * The canvas API seen by the editor and the floating toolbar. DesignCanvas
 * registers its live controller on mount; useCanvasApi() returns one stable
 * facade that forwards to whichever canvas is mounted (calls are no-ops while
 * none is), so callers never hold a stale reference.
 */

/**
 * @typedef {object} CanvasApi
 * @property {(options?: { animate?: boolean }) => void} fitToScreen
 * @property {() => void} zoomIn
 * @property {() => void} zoomOut
 * @property {(zoom: number, options?: { anchor?: {x:number,y:number}, animate?: boolean }) => void} zoomTo
 *   zoom in CSS px per garment unit (1 = 100 %); anchor in container px (default: centre)
 * @property {(bounds: {x:number,y:number,width:number,height:number}, options?: { padding?: number, animate?: boolean }) => void} centerOn
 *   bounds in garment units
 * @property {(point: {x:number,y:number}) => ({x:number,y:number} | null)} screenToGarment
 *   point in client (viewport) px, e.g. a PointerEvent's clientX/clientY
 * @property {() => ({ zoom: number, pan: {x:number,y:number}, fitZoom: number } | null)} getViewport
 * @property {() => boolean} isReady   true while a DesignCanvas is mounted
 */

/** @type {{ current: Partial<CanvasApi> | null }} */
const registry = { current: null };

/**
 * Called by DesignCanvas. Returns the unregister function.
 * @param {Partial<CanvasApi>} controller
 */
export function registerCanvasController(controller) {
  registry.current = controller;
  return () => {
    if (registry.current === controller) registry.current = null;
  };
}

const call = (name, fallback) => (...args) => {
  const fn = registry.current?.[name];
  return typeof fn === 'function' ? fn(...args) : fallback;
};

/** @type {Readonly<CanvasApi>} */
const facade = Object.freeze({
  fitToScreen: call('fitToScreen'),
  zoomIn: call('zoomIn'),
  zoomOut: call('zoomOut'),
  zoomTo: call('zoomTo'),
  centerOn: call('centerOn'),
  screenToGarment: call('screenToGarment', null),
  getViewport: call('getViewport', null),
  isReady: () => registry.current !== null,
});

/** The canvas API for non-React callers (commands, tests). */
export function getCanvasApi() {
  return facade;
}

/**
 * Canvas controls for the editor and toolbar: { fitToScreen, zoomIn, zoomOut,
 * zoomTo, centerOn(bounds), screenToGarment(point), getViewport, isReady }.
 * The returned object is stable for the lifetime of the app.
 * @returns {Readonly<CanvasApi>}
 */
export function useCanvasApi() {
  return facade;
}
