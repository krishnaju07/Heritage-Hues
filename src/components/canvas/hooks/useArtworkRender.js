import { useEffect, useRef, useState } from 'react';
import { useLatest } from '@/hooks';
import { AppError, reportError } from '@/utils';
import { renderEditorStack } from '../lib/editorRender.js';
import { previewScale } from '../lib/renderScale.js';
import { useRenderPrewarm } from './useRenderPrewarm.js';

const RAPID_MS = 300;
const REFINE_MS = 260;

/**
 * Renders the garment's live editor layers (stage → borders, shading, texture,
 * details) through the engine. The base is rebuilt only when what it draws
 * changes — regions, borders, fabric, realism, stage, garment, view, uploads
 * or a zoom past the shown resolution — never for motif edits. Rapid changes (slider drags)
 * render a light draft first and refine once things rest. Renders never
 * overlap: the latest request waits for the one in flight. While the person
 * rests, the next sharper scale is warmed ahead of a zoom (useRenderPrewarm).
 *
 * @param {{ project: object|null, garment: object|null, view: 'front'|'back', zoom: number,
 *           resolvers: object, enabled?: boolean }} input
 * @returns {{ layers: Awaited<ReturnType<typeof renderEditorStack>>, rendering: boolean, error: Error|null, retry: () => void }}
 */
export function useArtworkRender({ project, garment, view, zoom, resolvers, enabled = true }) {
  const [state, setState] = useState({ layers: null, rendering: true, error: null });
  const [attempt, setAttempt] = useState(0);
  const projectRef = useLatest(project);
  const queueRef = useRef({ running: false, pending: null, seq: 0, shown: 0 });
  const lastChangeRef = useRef(0);
  const refineRef = useRef(0);
  const aliveRef = useRef(true);
  const inputsRef = useRef(null);
  const shownScaleRef = useRef(0);

  const dpr = typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 3);
  const idleScale = previewScale({ zoom, dpr });

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      clearTimeout(refineRef.current);
    };
  }, []);

  const regions = project?.regions;
  const borders = project?.borders;
  const fabric = project?.fabric;
  const realism = project?.realism;
  const stage = project?.stage;

  useEffect(() => {
    if (!enabled || !garment || !regions) return undefined;
    const queue = queueRef.current;

    const run = async (request) => {
      queue.running = true;
      setState((s) => (s.rendering ? s : { ...s, rendering: true }));
      try {
        const current = projectRef.current;
        if (!current) return;
        const layers = await renderEditorStack({ project: current, garment, view: request.view, scale: request.scale, resolvers });
        if (layers && aliveRef.current && request.seq > queue.shown) {
          queue.shown = request.seq;
          shownScaleRef.current = request.scale;
          setState({ layers, rendering: Boolean(queue.pending), error: null });
        }
      } catch (error) {
        reportError(error, 'canvas render');
        if (aliveRef.current) {
          const shown = error instanceof AppError ? error : new AppError('canvas/render', 'The garment preview could not be drawn.', { cause: error });
          setState((s) => ({ ...s, rendering: false, error: shown }));
        }
      } finally {
        queue.running = false;
        const next = queue.pending;
        queue.pending = null;
        if (next && aliveRef.current) run(next);
        else if (aliveRef.current) setState((s) => (s.rendering ? { ...s, rendering: false } : s));
      }
    };

    const request = (scale) => {
      queue.seq += 1;
      const item = { scale, view, seq: queue.seq };
      if (queue.running) queue.pending = item;
      else run(item);
    };

    // Zoom alone: a sharper render only when zooming in past what is shown; zooming
    // out reuses the larger render (each new scale's first render is the costly one).
    const inputs = [garment, view, regions, borders, fabric, realism, stage, resolvers, attempt];
    const documentChanged = !inputsRef.current || inputs.some((value, i) => value !== inputsRef.current[i]);
    inputsRef.current = inputs;
    if (!documentChanged) {
      if (idleScale > shownScaleRef.current + 1e-6) request(idleScale);
      return undefined;
    }

    const now = performance.now();
    const rapid = now - lastChangeRef.current < RAPID_MS;
    lastChangeRef.current = now;
    clearTimeout(refineRef.current);
    if (rapid) {
      request(previewScale({ zoom, dpr, draft: true }));
      refineRef.current = setTimeout(() => request(idleScale), REFINE_MS);
    } else {
      request(idleScale);
    }
    return undefined;
    // zoom/dpr only matter through idleScale (bucketed), so they are not deps on their own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, garment, view, regions, borders, fabric, realism, stage, resolvers, idleScale, attempt, projectRef]);

  useRenderPrewarm({
    enabled: enabled && !state.error,
    project,
    garment,
    view,
    resolvers,
    shownScale: state.layers?.scale ?? 0,
    draftScale: previewScale({ zoom, dpr, draft: true }),
    isBusy: () => queueRef.current.running || Boolean(queueRef.current.pending),
  });

  const retry = () => setAttempt((n) => n + 1);
  return { ...state, retry };
}
