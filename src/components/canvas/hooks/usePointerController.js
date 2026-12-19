import { useEffect, useRef } from 'react';
import { useLatest } from '@/hooks';
import { motifsInRect, rectFromPoints } from '../lib/geometry.js';
import { hitTestCanvas, hitToTarget, sameHit } from '../lib/hitTest.js';
import { selectionFromMarquee, selectionOnMotifPress, selectionOnMotifRelease, selectedMotifIds } from '../lib/selection.js';
import { applyDragDelta, computeDragDelta, createMotifDrag, restoreDrag } from '../lib/motifDrag.js';
import { pinchViewport, screenToGarment } from '../lib/viewportMath.js';

const DRAG_THRESHOLD = { mouse: 3, pen: 4, touch: 8 };

/**
 * Pointer gestures on the canvas container (native pointer events; Konva is
 * used for drawing and hit tests only, plus its own Transformer handles):
 * select on click (motif, border band, region, nothing), shift/ctrl/⌘ to add,
 * drag selected motifs with alignment guides and grid snapping (Shift locks
 * the axis, ⌘/Ctrl suspends snapping), marquee on empty space, pan with the
 * hand tool, Space, the middle button or one finger, pinch-zoom with two
 * fingers, hover tracking and double-click to isolate a grouped motif (the
 * context menu is the UI kit's ContextMenu around the canvas). Motif nodes are moved imperatively during a drag and the move
 * is committed once on release.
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

    const setHover = (target) => {
      if (sameHit(hoverRef.current, target)) return;
      hoverRef.current = target;
      opts.current.actions.hover(target && target.type !== 'none' && target.type !== 'transformer' ? hitToTarget(target) : null);
    };

    const cursorForIdle = () => {
      const ctx = opts.current.getContext();
      if (ctx.mode !== 'edit' || ctx.tool === 'hand' || ctx.spaceHeld) return 'grab';
      return hoverRef.current?.type === 'motif' ? 'move' : 'default';
    };

    // ----- gestures -----------------------------------------------------------------------------
    const startPan = (event, point) => {
      gestureRef.current = { type: 'pan', pointerId: event.pointerId, start: point, startView: opts.current.viewport.get() };
      opts.current.setCursor('grabbing');
    };

    const startMotifPress = (event, point, hit) => {
      const ctx = opts.current.getContext();
      const additive = event.shiftKey || event.ctrlKey || event.metaKey;
      const press = selectionOnMotifPress({ selectedIds: selectedMotifIds(ctx.selection), hitId: hit.id, instances: ctx.motifs, additive });
      opts.current.actions.select({ type: 'motifs', ids: press.ids });
      gestureRef.current = { type: 'press-motif', pointerId: event.pointerId, pointerType: event.pointerType, start: point, hit, ids: press.ids, release: press.release };
    };

    const beginMotifDrag = (gesture) => {
      const ctx = opts.current.getContext();
      const session = createMotifDrag({
        ids: gesture.ids,
        motifs: ctx.motifs,
        findNode: (id) => stage()?.findOne(`#${id}`),
        silhouetteBounds: ctx.silhouetteBounds,
        regionBounds: ctx.regionBounds,
      });
      if (!session) return false;
      gesture.type = 'drag-motifs';
      gesture.session = session;
      gesture.delta = { dx: 0, dy: 0 };
      setHover(null);
      opts.current.setCursor('move');
      return true;
    };

    const updateMotifDrag = (gesture, point, event) => {
      const ctx = opts.current.getContext();
      const result = computeDragDelta(gesture.session, {
        start: gesture.start,
        point,
        zoom: opts.current.viewport.get().zoom,
        shiftKey: event.shiftKey,
        bypassSnap: event.ctrlKey || event.metaKey,
        grid: ctx.grid,
        snapGuides: ctx.snapGuides,
      });
      gesture.delta = { dx: result.dx, dy: result.dy };
      applyDragDelta(gesture.session, gesture.delta);
      opts.current.guidesRef.current = result.guides;
      drawInteraction();
    };

    const restoreMotifDrag = (gesture) => {
      if (gesture.session) restoreDrag(gesture.session);
      opts.current.guidesRef.current = [];
      drawInteraction();
    };

    const finishMarquee = (gesture, event) => {
      const ctx = opts.current.getContext();
      const rect = opts.current.marqueeRef.current;
      opts.current.marqueeRef.current = null;
      drawInteraction();
      if (!rect) return;
      const hitIds = motifsInRect(ctx.motifs, rect);
      const additive = event.shiftKey || event.ctrlKey || event.metaKey;
      const ids = selectionFromMarquee({ selectedIds: selectedMotifIds(ctx.selection), hitIds, instances: ctx.motifs, additive });
      opts.current.actions.select(ids.length ? { type: 'motifs', ids } : additive ? ctx.selection : { type: 'none' });
    };

    const clickEmpty = (point) => {
      const hit = hitAt(point);
      opts.current.actions.select(hitToTarget(hit));
    };

    const cancelGesture = () => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      if (gesture.type === 'drag-motifs') restoreMotifDrag(gesture);
      if (gesture.type === 'marquee') {
        opts.current.marqueeRef.current = null;
        drawInteraction();
      }
      gestureRef.current = null;
      opts.current.setCursor(cursorForIdle());
    };

    // ----- pointer events ---------------------------------------------------------------------
    const onPointerDown = (event) => {
      const point = local(event);
      if (event.pointerType === 'touch') {
        touchesRef.current.set(event.pointerId, point);
        if (touchesRef.current.size === 2) {
          cancelGesture();
          const points = [...touchesRef.current.values()];
          gestureRef.current = { type: 'pinch', startView: opts.current.viewport.get(), startPoints: points };
          return;
        }
        if (touchesRef.current.size > 2) return;
      }
      if (gestureRef.current || !onArtwork(event)) return;
      if (event.button === 2) return; // context menu has its own event
      const ctx = opts.current.getContext();
      container.focus({ preventScroll: true });
      opts.current.viewport.stopAnimation();

      const wantsPan = event.button === 1 || ctx.tool === 'hand' || ctx.spaceHeld || ctx.mode !== 'edit';
      if (wantsPan) {
        event.preventDefault();
        container.setPointerCapture?.(event.pointerId);
        startPan(event, point);
        return;
      }
      if (event.button !== 0) return;
      const hit = hitAt(point);
      if (hit.type === 'transformer') return; // Konva's Transformer handles its own handles
      container.setPointerCapture?.(event.pointerId);
      if (hit.type === 'motif') {
        startMotifPress(event, point, hit);
        return;
      }
      gestureRef.current = {
        type: event.pointerType === 'touch' ? 'press-empty-touch' : 'press-empty',
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        start: point,
      };
    };

    const onPointerMove = (event) => {
      const point = local(event);
      if (event.pointerType === 'touch' && touchesRef.current.has(event.pointerId)) {
        touchesRef.current.set(event.pointerId, point);
      }
      const gesture = gestureRef.current;
      opts.current.onPointerTrack?.(point, event);

      if (gesture?.type === 'pinch') {
        if (touchesRef.current.size < 2) return;
        const points = [...touchesRef.current.values()].slice(0, 2);
        opts.current.viewport.set(pinchViewport(gesture.startView, gesture.startPoints, points, opts.current.viewport.getFitZoom()));
        return;
      }
      if (!gesture) {
        if (event.pointerType !== 'mouse' || event.buttons) return;
        if (!onArtwork(event)) {
          setHover(null);
          return;
        }
        cancelAnimationFrame(hoverFrameRef.current);
        hoverFrameRef.current = requestAnimationFrame(() => {
          const ctx = opts.current.getContext();
          if (ctx.mode !== 'edit') return setHover(null);
          setHover(hitAt(point));
          opts.current.setCursor(cursorForIdle());
        });
        return;
      }
      if (event.pointerId !== gesture.pointerId) return;
      const moved = Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y);
      const threshold = DRAG_THRESHOLD[gesture.pointerType] ?? 3;

      switch (gesture.type) {
        case 'pan': {
          const { zoom, pan } = gesture.startView;
          opts.current.viewport.set({ zoom, pan: { x: pan.x + point.x - gesture.start.x, y: pan.y + point.y - gesture.start.y } });
          break;
        }
        case 'press-motif':
          if (moved >= threshold && beginMotifDrag(gesture)) updateMotifDrag(gesture, point, event);
          break;
        case 'drag-motifs':
          updateMotifDrag(gesture, point, event);
          break;
        case 'press-empty':
          if (moved >= threshold) {
            gesture.type = 'marquee';
            gesture.origin = toGarment(gesture.start);
          }
          break;
        case 'press-empty-touch':
          if (moved >= threshold) startPan({ pointerId: gesture.pointerId }, gesture.start);
          break;
        default:
          break;
      }
      if (gestureRef.current?.type === 'marquee') {
        opts.current.marqueeRef.current = rectFromPoints(gestureRef.current.origin, toGarment(point));
        drawInteraction();
      }
    };

    const onPointerUp = (event) => {
      if (event.pointerType === 'touch') {
        touchesRef.current.delete(event.pointerId);
        if (gestureRef.current?.type === 'pinch') {
          if (touchesRef.current.size === 0) gestureRef.current = null;
          return;
        }
      }
      const gesture = gestureRef.current;
      if (!gesture || event.pointerId !== gesture.pointerId) return;
      container.releasePointerCapture?.(event.pointerId);
      gestureRef.current = null;
      const ctx = opts.current.getContext();
      const point = local(event);

      switch (gesture.type) {
        case 'press-motif': {
          const ids = selectionOnMotifRelease({ selectedIds: gesture.ids, hitId: gesture.hit.id, instances: ctx.motifs, release: gesture.release });
          opts.current.actions.select(ids.length ? { type: 'motifs', ids } : { type: 'none' });
          break;
        }
        case 'drag-motifs': {
          const { dx, dy } = gesture.delta;
          opts.current.guidesRef.current = [];
          drawInteraction();
          if (dx || dy) opts.current.actions.moveMotifs(gesture.session.nodes.map((n) => n.id), dx, dy);
          break;
        }
        case 'marquee':
          finishMarquee(gesture, event);
          break;
        case 'press-empty':
        case 'press-empty-touch':
          clickEmpty(point);
          break;
        default:
          break;
      }
      opts.current.setCursor(cursorForIdle());
    };

    const onPointerCancel = (event) => {
      touchesRef.current.delete(event.pointerId);
      cancelGesture();
    };

    const onPointerLeave = (event) => {
      if (event.pointerType !== 'mouse') return;
      if (!gestureRef.current) setHover(null);
      opts.current.onPointerTrack?.(null, event);
    };

    const onDoubleClick = (event) => {
      if (!onArtwork(event)) return;
      const ctx = opts.current.getContext();
      if (ctx.mode !== 'edit' || ctx.tool === 'hand') return;
      const hit = hitAt(local(event), { motifsOnly: true });
      if (hit.type === 'motif') opts.current.actions.select({ type: 'motifs', ids: [hit.id] });
    };

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && gestureRef.current && gestureRef.current.type !== 'pinch') {
        event.stopPropagation();
        cancelGesture();
      }
    };

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerCancel);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('dblclick', onDoubleClick);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      cancelAnimationFrame(hoverFrameRef.current);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerCancel);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('dblclick', onDoubleClick);
      window.removeEventListener('keydown', onKeyDown, true);
    };
    // Everything except the element is read through `opts`, so listeners bind once per element.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.container]);

  return gestureRef;
}
