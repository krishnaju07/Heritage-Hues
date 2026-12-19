/*
 * Touches on the canvas and the two-finger pinch: zoom and pan follow the
 * fingers from where the pinch began.
 */
import { pinchViewport } from '../../lib/viewportMath.js';

/**
 * @param {ReturnType<typeof import('./pointerTools.js').createPointerTools>} tools
 * @param {{ current: Map<number, {x:number,y:number}> }} touchesRef  touch pointers currently down
 */
export function createPinchGesture({ opts }, touchesRef) {
  /** Record a finger going down; returns how many are down. */
  const press = (event, point) => {
    touchesRef.current.set(event.pointerId, point);
    return touchesRef.current.size;
  };

  /** @returns {{ type: 'pinch', startView: object, startPoints: Array<{x:number,y:number}> }} */
  const begin = () => ({ type: 'pinch', startView: opts.current.viewport.get(), startPoints: [...touchesRef.current.values()] });

  const track = (event, point) => {
    if (touchesRef.current.has(event.pointerId)) touchesRef.current.set(event.pointerId, point);
  };

  const update = (gesture) => {
    if (touchesRef.current.size < 2) return;
    const points = [...touchesRef.current.values()].slice(0, 2);
    opts.current.viewport.set(pinchViewport(gesture.startView, gesture.startPoints, points, opts.current.viewport.getFitZoom()));
  };

  /** Forget a finger; returns how many are still down. */
  const release = (event) => {
    touchesRef.current.delete(event.pointerId);
    return touchesRef.current.size;
  };

  return { press, begin, track, update, release };
}
