import { useEffect, useRef } from 'react';
import { useLatest } from '@/hooks';
import { reportError } from '@/utils';
import { renderEditorStack } from '../lib/editorRender.js';
import { scheduleIdle } from '../lib/idle.js';
import { nextPreviewScale } from '../lib/renderScale.js';
import { useUserResting } from './useUserResting.js';

/** Quiet time after the last zoom, edit or input before warming starts. */
const QUIET_MS = 1200;
/** Wait before asking again while a render runs or the person is busy. */
const RETRY_MS = 600;
const IDLE_TIMEOUT_MS = 4000;

/**
 * Warms the engine for the render scales the canvas is likely to need next,
 * while the person rests and the browser is idle:
 * - the rung above the one on screen, so the first zoom into a sharper
 *   resolution finds its fold fields, occlusion, overlays and region pieces
 *   cached instead of building them while the view waits (re-warmed after edits);
 * - once per garment view, the draft rung that slider drags render at.
 * The renders themselves are dropped; only the engine caches keep them.
 *
 * @param {{ enabled: boolean, project: object|null, garment: object|null, view: 'front'|'back',
 *           resolvers: object, shownScale: number, draftScale: number, isBusy: () => boolean }} input
 *   shownScale: scale of the layers on screen; isBusy: true while a canvas render is queued or running
 */
export function useRenderPrewarm({ enabled, project, garment, view, resolvers, shownScale, draftScale, isBusy }) {
  const projectRef = useLatest(project);
  const busyRef = useLatest(isBusy);
  const warmedDraftsRef = useRef(new Set());
  const isResting = useUserResting();

  const regions = project?.regions;
  const borders = project?.borders;
  const fabric = project?.fabric;
  const realism = project?.realism;
  const stage = project?.stage;

  useEffect(() => {
    if (!enabled || !garment || !regions || !(shownScale > 0)) return undefined;
    const draftKey = `${garment.id}|${view}|${draftScale}`;
    const queue = [nextPreviewScale(shownScale)];
    if (draftScale > 0 && draftScale < shownScale && !warmedDraftsRef.current.has(draftKey)) queue.push(draftScale);
    const jobs = queue.filter(Boolean);
    if (!jobs.length) return undefined;

    let cancelled = false;
    let cancelPending = () => {};
    const schedule = (delay) => {
      cancelPending = scheduleIdle(step, { delay, timeout: IDLE_TIMEOUT_MS });
    };
    const blocked = () => busyRef.current() || !isResting(QUIET_MS);

    async function step() {
      if (cancelled) return;
      if (blocked()) {
        schedule(RETRY_MS);
        return;
      }
      const scale = jobs[0];
      try {
        const layers = await renderEditorStack({
          project: projectRef.current,
          garment,
          view,
          scale,
          resolvers,
          isCancelled: () => cancelled || blocked(),
        });
        if (cancelled) return;
        if (!layers) {
          schedule(RETRY_MS);
          return;
        }
      } catch (error) {
        // The canvas render reports failures to the person; this only loses the head start.
        reportError(error, 'canvas render warm-up');
        return;
      }
      if (scale === draftScale) warmedDraftsRef.current.add(draftKey);
      jobs.shift();
      if (jobs.length) schedule(0);
    }

    schedule(QUIET_MS);
    return () => {
      cancelled = true;
      cancelPending();
    };
    // The document parts listed are what the base layers draw; the project itself is read through a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, garment, view, regions, borders, fabric, realism, stage, resolvers, shownScale, draftScale]);
}
