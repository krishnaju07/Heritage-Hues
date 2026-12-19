/*
 * Overlay layer stack. Popovers, menus, listboxes, dialogs and sheets register
 * here while open; one shared document listener sends Escape and outside
 * presses to the top-most layer only, so a listbox inside a dialog closes
 * before the dialog does, and two layers never react to one key press.
 */

/**
 * @typedef {object} Layer
 * @property {(target: EventTarget | null) => boolean} contains  target is inside the layer (or its trigger)
 * @property {() => { onEscape?: (event: KeyboardEvent) => void, onOutsidePress?: (event: PointerEvent) => void }} getHandlers
 */

/** @type {Layer[]} */
const layers = [];
let installed = false;

const topLayer = () => layers[layers.length - 1] ?? null;

function handleKeyDown(event) {
  // Components that consume Escape themselves (clear a search, revert a field)
  // call preventDefault first; React handlers run before this document listener.
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
  const onEscape = topLayer()?.getHandlers().onEscape;
  if (!onEscape) return;
  event.preventDefault();
  onEscape(event);
}

function handlePointerDown(event) {
  const top = topLayer();
  const onOutsidePress = top?.getHandlers().onOutsidePress;
  if (!onOutsidePress || top.contains(event.target)) return;
  onOutsidePress(event);
}

function install() {
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('pointerdown', handlePointerDown, true);
  installed = true;
}

function uninstall() {
  document.removeEventListener('keydown', handleKeyDown);
  document.removeEventListener('pointerdown', handlePointerDown, true);
  installed = false;
}

/**
 * Push a layer on top of the stack.
 * @param {Layer} layer
 * @returns {() => void} remove the layer
 */
export function registerLayer(layer) {
  layers.push(layer);
  if (!installed && typeof document !== 'undefined') install();
  return () => {
    const index = layers.indexOf(layer);
    if (index >= 0) layers.splice(index, 1);
    if (layers.length === 0 && installed) uninstall();
  };
}

/** @param {Layer} layer */
export function isTopLayer(layer) {
  return topLayer() === layer;
}

/** Number of open layers (tests, debugging). */
export function getLayerCount() {
  return layers.length;
}
