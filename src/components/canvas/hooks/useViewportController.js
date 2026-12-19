import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLatest } from '@/hooks';
import {
  ARTBOARD_BOUNDS,
  clampZoom,
  defaultFitInsets,
  fitViewport,
  sameViewport,
  stepZoom,
  zoomAroundPoint,
} from '../lib/viewportMath.js';

const SETTLE_MS = 320;
const ANIMATION_MS = 220;
const easeOutQuint = (t) => 1 - (1 - t) ** 5;

/**
 * Owns the stage transform (zoom + pan). Changes are applied to the Konva
 * stage imperatively (no React render per wheel tick or pointer move),
 * broadcast to HTML overlays through `subscribe`, written back to the editor
 * store once per frame, and `settledZoom` updates only after the zoom rests
 * (it drives render resolution).
 *
 * @param {{ stageRef: { current: any }, size: { width: number, height: number },
 *           insets?: { top: number, right: number, bottom: number, left: number },
 *           reducedMotion?: boolean,
 *           onCommit?: (view: { zoom: number, pan: {x:number,y:number} }) => void,
 *           onFitZoom?: (fitZoom: number) => void }} options
 */
export function useViewportController({ stageRef, size, insets, reducedMotion = false, onCommit, onFitZoom }) {
  const viewRef = useRef({ zoom: 0.5, pan: { x: 0, y: 0 } });
  const fitZoomRef = useRef(0.5);
  const autoFitRef = useRef(true);
  const listenersRef = useRef(new Set());
  const commitFrameRef = useRef(0);
  const settleTimerRef = useRef(0);
  const animationRef = useRef(0);
  const [settledZoom, setSettledZoom] = useState(0.5);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const commitRef = useLatest(onCommit);
  const onFitZoomRef = useLatest(onFitZoom);
  const sizeRef = useLatest(size);
  const fitInsets = useMemo(() => insets ?? defaultFitInsets(size), [insets, size]);
  const insetsRef = useLatest(fitInsets);

  const applyToStage = useCallback(
    (view) => {
      const stage = stageRef.current;
      if (!stage) return;
      stage.scale({ x: view.zoom, y: view.zoom });
      stage.position(view.pan);
      stage.batchDraw();
    },
    [stageRef],
  );

  const set = useCallback(
    (next, { user = true } = {}) => {
      const view = { zoom: clampZoom(next.zoom, fitZoomRef.current), pan: { x: next.pan.x, y: next.pan.y } };
      if (user) autoFitRef.current = false;
      if (readyRef.current && sameViewport(view, viewRef.current)) return;
      viewRef.current = view;
      applyToStage(view);
      listenersRef.current.forEach((fn) => fn(view));
      if (!commitFrameRef.current) {
        commitFrameRef.current = requestAnimationFrame(() => {
          commitFrameRef.current = 0;
          commitRef.current?.(viewRef.current);
        });
      }
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = setTimeout(() => setSettledZoom(viewRef.current.zoom), SETTLE_MS);
    },
    [applyToStage, commitRef],
  );

  const stopAnimation = useCallback(() => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    animationRef.current = 0;
  }, []);

  /** Animate (200 ms, ease-out) unless reduced motion is on or `animate` is false. */
  const animateTo = useCallback(
    (target, { animate = true, user = true } = {}) => {
      stopAnimation();
      if (!animate || reducedMotion) {
        set(target, { user });
        return;
      }
      const from = viewRef.current;
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / ANIMATION_MS);
        const k = easeOutQuint(t);
        // Interpolate zoom geometrically so it feels even at every scale.
        const zoom = from.zoom * (target.zoom / from.zoom) ** k;
        set(
          { zoom, pan: { x: from.pan.x + (target.pan.x - from.pan.x) * k, y: from.pan.y + (target.pan.y - from.pan.y) * k } },
          { user },
        );
        animationRef.current = t < 1 ? requestAnimationFrame(tick) : 0;
      };
      animationRef.current = requestAnimationFrame(tick);
    },
    [reducedMotion, set, stopAnimation],
  );

  const fit = useCallback(
    (options = {}) => {
      const s = sizeRef.current;
      if (!s.width || !s.height) return;
      autoFitRef.current = true;
      animateTo(fitViewport(s, ARTBOARD_BOUNDS, insetsRef.current), { ...options, user: false });
    },
    [animateTo, insetsRef, sizeRef],
  );

  const center = useCallback(() => {
    const s = sizeRef.current;
    return { x: s.width / 2, y: s.height / 2 };
  }, [sizeRef]);

  const zoomTo = useCallback(
    (zoom, { anchor, animate = true } = {}) => {
      const target = zoomAroundPoint(viewRef.current, clampZoom(zoom, fitZoomRef.current), anchor ?? center());
      animateTo(target, { animate });
    },
    [animateTo, center],
  );

  const zoomBy = useCallback(
    (factor, anchor) => {
      stopAnimation();
      const zoom = clampZoom(viewRef.current.zoom * factor, fitZoomRef.current);
      set(zoomAroundPoint(viewRef.current, zoom, anchor ?? center()));
    },
    [center, set, stopAnimation],
  );

  const zoomStep = useCallback((direction) => zoomTo(stepZoom(viewRef.current.zoom, direction)), [zoomTo]);

  const panBy = useCallback(
    (dx, dy) => {
      stopAnimation();
      const { zoom, pan } = viewRef.current;
      set({ zoom, pan: { x: pan.x + dx, y: pan.y + dy } });
    },
    [set, stopAnimation],
  );

  const centerOn = useCallback(
    (bounds, { padding = 48, animate = true } = {}) => {
      const s = sizeRef.current;
      if (!s.width || !s.height || !bounds) return;
      const base = insetsRef.current;
      const pad = { top: base.top + padding, right: base.right + padding, bottom: base.bottom + padding, left: base.left + padding };
      const target = fitViewport(s, bounds, pad, { maxZoom: 4 });
      animateTo({ ...target, zoom: clampZoom(target.zoom, fitZoomRef.current) }, { animate });
    },
    [animateTo, insetsRef, sizeRef],
  );

  const subscribe = useCallback((fn) => {
    listenersRef.current.add(fn);
    return () => listenersRef.current.delete(fn);
  }, []);

  const get = useCallback(() => viewRef.current, []);
  const getFitZoom = useCallback(() => fitZoomRef.current, []);

  // Container resized: refresh the fit zoom; keep fitting until the person zooms or pans.
  useEffect(() => {
    if (!size.width || !size.height) return;
    const fitView = fitViewport(size, ARTBOARD_BOUNDS, fitInsets);
    fitZoomRef.current = fitView.zoom;
    onFitZoomRef.current?.(fitView.zoom);
    if (autoFitRef.current || !readyRef.current) {
      set(fitView, { user: false });
      setSettledZoom(fitView.zoom);
    } else {
      applyToStage(viewRef.current);
    }
    readyRef.current = true;
    setReady(true);
  }, [size, fitInsets, onFitZoomRef, set, applyToStage]);

  useEffect(
    () => () => {
      cancelAnimationFrame(commitFrameRef.current);
      clearTimeout(settleTimerRef.current);
      stopAnimation();
    },
    [stopAnimation],
  );

  return useMemo(
    () => ({
      get,
      set,
      fit,
      zoomTo,
      zoomBy,
      zoomStep,
      panBy,
      centerOn,
      subscribe,
      getFitZoom,
      stopAnimation,
      applyToStage,
      settledZoom,
      ready,
    }),
    [get, set, fit, zoomTo, zoomBy, zoomStep, panBy, centerOn, subscribe, getFitZoom, stopAnimation, applyToStage, settledZoom, ready],
  );
}
