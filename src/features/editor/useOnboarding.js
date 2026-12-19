import { useCallback, useEffect, useReducer, useRef } from 'react';
import { STORAGE_KEYS } from '@/constants';
import { useLocalStorageState } from '@/hooks';
import {
  COACH_STEPS,
  INITIAL_ONBOARDING,
  createOnboardingRecord,
  isOnboardingRecord,
  isOnboardingSeen,
  onboardingReducer,
} from './onboarding.js';

/** Let the canvas paint first so the coach mark points at something real. */
const START_DELAY_MS = 900;

/**
 * First-visit tour controller.
 * Starts once per visitor when `ready` turns true; finishing or skipping is
 * remembered under STORAGE_KEYS.onboarding. `restart()` replays it on demand.
 *
 * @param {{ ready: boolean }} options
 */
export function useOnboarding({ ready }) {
  const [record, setRecord] = useLocalStorageState(STORAGE_KEYS.onboarding, null, {
    validate: isOnboardingRecord,
  });
  const seen = isOnboardingSeen(record);
  const [state, dispatch] = useReducer(
    (s, a) => onboardingReducer(s, a, COACH_STEPS.length),
    INITIAL_ONBOARDING,
  );
  const autoStarted = useRef(false);

  useEffect(() => {
    if (!ready || seen || autoStarted.current) return undefined;
    const timer = window.setTimeout(() => {
      autoStarted.current = true;
      dispatch({ type: 'start' });
    }, START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready, seen]);

  const finish = useCallback(
    (outcome) => {
      dispatch({ type: 'finish' });
      setRecord(createOnboardingRecord(outcome));
    },
    [setRecord],
  );

  const next = useCallback(() => {
    if (state.index + 1 >= COACH_STEPS.length) finish('completed');
    else dispatch({ type: 'next' });
  }, [finish, state.index]);

  const back = useCallback(() => dispatch({ type: 'back' }), []);
  const skip = useCallback(() => finish('skipped'), [finish]);
  const restart = useCallback(() => {
    autoStarted.current = true;
    dispatch({ type: 'start' });
  }, []);

  return {
    active: state.active,
    index: state.index,
    step: state.active ? COACH_STEPS[state.index] : null,
    total: COACH_STEPS.length,
    next,
    back,
    skip,
    restart,
  };
}
