/**
 * Shared z-index scale. Popovers, menus, listboxes, dialogs and sheets share
 * `overlay`: they portal to <body> in the order they open, so a popover opened
 * from a dialog sits above it, and the layer stack (hooks/layerStack.js) decides
 * which one handles Escape. Toasts and tooltips float above every overlay.
 */
export const Z_LAYERS = Object.freeze({
  base: 0,
  raised: 10,
  sticky: 20,
  floating: 30,
  overlay: 50,
  toast: 70,
  tooltip: 80,
});
