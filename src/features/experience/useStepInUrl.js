import { useEffect } from 'react';
import { useLatest } from '@/hooks';
import { FRAMES_STEP, STEP_PARAM } from './lib/experienceUrls.js';
import { STEPS } from './lib/slideshowState.js';

/**
 * Keeps `?step=frames` in step with the frame chooser, both ways.
 * - State → URL with `replace`: steps are not history entries, but a refresh, or Back from the
 *   studio, lands on the chooser again (with any ?print= kept).
 * - URL → state: a link to `/?step=frames` while the page is already open.
 * Each direction runs only on its own change, so the two never undo each other.
 *
 * @param {object} options
 * @param {string} options.step
 * @param {boolean} options.urlFrames   the URL asks for the chooser
 * @param {(update: (prev: URLSearchParams) => URLSearchParams, options: object) => void} options.setSearchParams
 * @param {(action: object) => void} options.dispatch
 * @param {boolean} options.enabled     false while the page is leaving: the URL is the next room's
 */
export function useStepInUrl({ step, urlFrames, setSearchParams, dispatch, enabled }) {
  const latest = useLatest({ step, urlFrames, setSearchParams, enabled });

  useEffect(() => {
    const current = latest.current;
    if (!current.enabled) return;
    const wantFrames = step === STEPS.choose;
    if (wantFrames === current.urlFrames) return;
    current.setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (wantFrames) next.set(STEP_PARAM, FRAMES_STEP);
        else next.delete(STEP_PARAM);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [step, latest]);

  useEffect(() => {
    const current = latest.current;
    if (!current.enabled) return;
    if (urlFrames && current.step !== STEPS.choose) dispatch({ type: 'choose' });
    else if (!urlFrames && current.step === STEPS.choose) dispatch({ type: 'return' });
  }, [urlFrames, dispatch, latest]);
}
