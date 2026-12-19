/*
 * Panning by dragging: the hand tool, Space, the middle button, preview mode,
 * or one finger on empty space.
 */

/** @param {ReturnType<typeof import('./pointerTools.js').createPointerTools>} tools */
export function createPanGesture({ opts }) {
  /** @returns {{ type: 'pan', pointerId: number, start: {x:number,y:number}, startView: object }} */
  const start = (pointerId, point) => {
    const gesture = { type: 'pan', pointerId, start: point, startView: opts.current.viewport.get() };
    opts.current.setCursor('grabbing');
    return gesture;
  };

  const move = (gesture, point) => {
    const { zoom, pan } = gesture.startView;
    opts.current.viewport.set({ zoom, pan: { x: pan.x + point.x - gesture.start.x, y: pan.y + point.y - gesture.start.y } });
  };

  return { start, move };
}
