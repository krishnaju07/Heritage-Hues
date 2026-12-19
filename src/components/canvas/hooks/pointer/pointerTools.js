/*
 * Shared helpers for the canvas pointer gestures (usePointerController):
 * container coordinates, garment coordinates, the Konva stage, whether an
 * event landed on the drawing itself, hit tests and interaction-layer redraws.
 */
import { hitTestCanvas } from '../../lib/hitTest.js';
import { screenToGarment } from '../../lib/viewportMath.js';

/**
 * @param {HTMLElement} container  the canvas container element
 * @param {{ current: object }} opts latest usePointerController options
 */
export function createPointerTools(container, opts) {
  const local = (event) => {
    const rect = container.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const toGarment = (point) => screenToGarment(point, opts.current.viewport.get());
  const stage = () => opts.current.stageRef.current;
  // Only presses on the drawing itself start gestures; HTML overlays inside the
  // container (compare handle, messages) handle their own events.
  const onArtwork = (event) => {
    const content = stage()?.content;
    return !!content && event.target instanceof Node && content.contains(event.target);
  };
  const drawInteraction = () => opts.current.interactionLayerRef.current?.batchDraw();

  const hitAt = (point, extra = {}) => {
    const ctx = opts.current.getContext();
    return hitTestCanvas({
      stage: stage(),
      point,
      garmentPoint: toGarment(point),
      garment: ctx.garment,
      view: ctx.view,
      project: ctx.project,
      ...extra,
    });
  };

  return { container, opts, local, toGarment, stage, onArtwork, drawInteraction, hitAt };
}
