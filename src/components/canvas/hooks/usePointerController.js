import { useEffect, useRef } from 'react';
import { useLatest } from '@/hooks';
import { createHoverTracker } from './pointer/hoverTracker.js';
import { createMarqueeGesture } from './pointer/marqueeGesture.js';
import { createMotifGesture } from './pointer/motifGesture.js';
import { createPanGesture } from './pointer/panGesture.js';
import { createPinchGesture } from './pointer/pinchGesture.js';
import { createPointerTools } from './pointer/pointerTools.js';

const DRAG_THRESHOLD = { mouse: 3, pen: 4, touch: 8 };

/**
 * Pointer gestures on the canvas container (native pointer events; Konva is
 * used for drawing and hit tests only, plus its own Transformer handles):
 * select on click (motif, border band, region, nothing), shift/ctrl/⌘ to add,
 * drag selected motifs with alignment guides and grid snapping (Shift locks
 * the axis, ⌘/Ctrl suspends snapping), marquee on empty space, pan with the
 * hand tool, Space, the middle button or one finger, pinch-zoom with two
 * fingers, hover tracking and double-click to isolate a grouped motif (the
 * context menu is the UI kit's ContextMenu around the canvas). Motif nodes are
 * moved imperatively during a drag and the move is committed once on release.
 *
 * This hook owns the listeners and the one gesture in progress; each gesture
 * family lives in ./pointer (motifs, marquee and clicks, pan, pinch, hover).
 *
 * @param {object} options
 * @param {HTMLElement|null} options.container   the canvas container element
 * @param {{ current: object|null }} options.stageRef
 * @param {object} options.viewport           useViewportController result
 * @param {{ current: object|null }} options.interactionLayerRef
 * @param {{ current: object[] }} options.guidesRef
 * @param {{ current: object|null }} options.marqueeRef
 * @param {() => object} options.getContext   latest { project, view, garment, motifs, selection, tool, mode, grid, snapGuides, regionBounds, silhouetteBounds, spaceHeld }
 * @param {{ select: Function, hover: Function, moveMotifs: Function }} options.actions
 * @param {(point: {x:number,y:number}|null, event?: PointerEvent) => void} [options.onPointerTrack]
 * @param {(cursor: string) => void} options.setCursor
 * @returns {{ current: object|null }} the gesture in progress
 */
export function usePointerController(options) {
  const opts = useLatest(options);
  const gestureRef = useRef(null);
  const touchesRef = useRef(new Map());
  const hoverRef = useRef(null);
  const hoverFrameRef = useRef(0);

  useEffect(() => {
    const container = options.container;
    if (!container) return undefined;

    const tools = createPointerTools(container, opts);
    const { local, onArtwork, hitAt } = tools;
    const hover = createHoverTracker(tools, { hoverRef, frameRef: hoverFrameRef });
    const pan = createPanGesture(tools);
    const pinch = createPinchGesture(tools, touchesRef);
    const motif = createMotifGesture(tools, { clearHover: () => hover.set(null) });
    const marquee = createMarqueeGesture(tools);

    const cancelGesture = () => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      if (gesture.type === 'drag-motifs') motif.restore(gesture);
      if (gesture.type === 'marquee') marquee.clear();
      gestureRef.current = null;
      opts.current.setCursor(hover.cursorForIdle());
    };

    const onPointerDown = (event) => {
      const point = local(event);
      if (event.pointerType === 'touch') {
        const touches = pinch.press(event, point);
        if (touches === 2) {
          cancelGesture();
          gestureRef.current = pinch.begin();
          return;
        }
        if (touches > 2) return;
      }
      if (gestureRef.current || !onArtwork(event)) return;
      if (event.button === 2) return; // context menu has its own event
      const ctx = opts.current.getContext();
      // Konva cancels the mouse events that would focus the canvas, so focus it here; the
      // marker hides the keyboard focus ring until a key is pressed.
      container.dataset.pointerFocus = '';
      container.focus({ preventScroll: true });
      opts.current.viewport.stopAnimation();

      const wantsPan = event.button === 1 || ctx.tool === 'hand' || ctx.spaceHeld || ctx.mode !== 'edit';
      if (wantsPan) {
        event.preventDefault();
        container.setPointerCapture?.(event.pointerId);
        gestureRef.current = pan.start(event.pointerId, point);
        return;
      }
      if (event.button !== 0) return;
      const hit = hitAt(point);
      if (hit.type === 'transformer') return; // Konva's Transformer handles its own handles
      container.setPointerCapture?.(event.pointerId);
      gestureRef.current = hit.type === 'motif' ? motif.press(event, point, hit) : marquee.press(event, point);
    };

    const onPointerMove = (event) => {
      const point = local(event);
      if (event.pointerType === 'touch') pinch.track(event, point);
      const gesture = gestureRef.current;
      opts.current.onPointerTrack?.(point, event);

      if (gesture?.type === 'pinch') {
        pinch.update(gesture);
        return;
      }
      if (!gesture) {
        hover.move(event, point);
        return;
      }
      if (event.pointerId !== gesture.pointerId) return;
      const moved = Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y);
      const pastThreshold = moved >= (DRAG_THRESHOLD[gesture.pointerType] ?? 3);

      switch (gesture.type) {
        case 'pan':
          pan.move(gesture, point);
          break;
        case 'press-motif':
        case 'drag-motifs':
          motif.move(gesture, point, event, pastThreshold);
          break;
        case 'press-empty':
        case 'marquee':
          marquee.move(gesture, point, pastThreshold);
          break;
        case 'press-empty-touch':
          if (pastThreshold) gestureRef.current = pan.start(gesture.pointerId, gesture.start);
          break;
        default:
          break;
      }
    };

    const onPointerUp = (event) => {
      if (event.pointerType === 'touch') {
        const touches = pinch.release(event);
        if (gestureRef.current?.type === 'pinch') {
          if (touches === 0) gestureRef.current = null;
          return;
        }
      }
      const gesture = gestureRef.current;
      if (!gesture || event.pointerId !== gesture.pointerId) return;
      container.releasePointerCapture?.(event.pointerId);
      gestureRef.current = null;

      switch (gesture.type) {
        case 'press-motif':
        case 'drag-motifs':
          motif.release(gesture);
          break;
        case 'marquee':
          marquee.finish(event);
          break;
        case 'press-empty':
        case 'press-empty-touch':
          marquee.click(local(event));
          break;
        default:
          break;
      }
      opts.current.setCursor(hover.cursorForIdle());
    };

    const onPointerCancel = (event) => {
      pinch.release(event);
      cancelGesture();
    };

    const onPointerLeave = (event) => {
      if (event.pointerType !== 'mouse') return;
      if (!gestureRef.current) hover.set(null);
      opts.current.onPointerTrack?.(null, event);
    };

    const onDoubleClick = (event) => {
      if (onArtwork(event)) motif.isolate(local(event));
    };

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && gestureRef.current && gestureRef.current.type !== 'pinch') {
        event.stopPropagation();
        cancelGesture();
      }
    };

    const listeners = {
      pointerdown: onPointerDown,
      pointermove: onPointerMove,
      pointerup: onPointerUp,
      pointercancel: onPointerCancel,
      pointerleave: onPointerLeave,
      dblclick: onDoubleClick,
    };
    for (const [type, fn] of Object.entries(listeners)) container.addEventListener(type, fn);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      hover.cancel();
      for (const [type, fn] of Object.entries(listeners)) container.removeEventListener(type, fn);
      window.removeEventListener('keydown', onKeyDown, true);
    };
    // Everything except the element is read through `opts`, so listeners bind once per element.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.container]);

  return gestureRef;
}
