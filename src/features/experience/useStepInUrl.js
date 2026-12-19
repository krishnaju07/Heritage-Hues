import { useEffect } from 'react';
import { useLatest } from '@/hooks';
import { STEP_PARAM } from './lib/experienceUrls.js';

/**
 * Keeps `?step=` in step with the flow, both ways, canonically: the parameter is left out when
 * the step is the entry step (the question, or the chooser when a look or print came along).
 * - State → URL with `replace`: steps are not history entries, but a refresh, or Back from the
 *   studio, lands on the same step again (with ?look= and ?print= kept).
 * - URL → state: a link into this page while it is open (`/create?look=04`, `/create`).
 * Each direction runs only on its own change, so the two never undo each other.
 *
 * @param {object} options
 * @param {string} options.step         current step of the state machine
 * @param {string} options.urlStep      step the URL stands for (readExperienceParams().step)
 * @param {string} options.entry        step the URL stands for without ?step= (…().entry)
 * @param {(update: (prev: URLSearchParams) => URLSearchParams, options: object) => void} options.setSearchParams
 * @param {(action: object) => void} options.dispatch
 * @param {boolean} options.enabled     false while the page is leaving: the URL is the next room's
 */
export function useStepInUrl({ step, urlStep, entry, setSearchParams, dispatch, enabled }) {
  const latest = useLatest({ step, urlStep, entry, setSearchParams, enabled });

  useEffect(() => {
    const current = latest.current;
    if (!current.enabled || step === current.urlStep) return;
    current.setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (step === current.entry) next.delete(STEP_PARAM);
        else next.set(STEP_PARAM, step);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [step, latest]);

  useEffect(() => {
    const current = latest.current;
    if (!current.enabled || urlStep === current.step) return;
    dispatch({ type: 'enter', step: urlStep });
  }, [urlStep, dispatch, latest]);
}
