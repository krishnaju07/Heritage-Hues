import { describe, expect, it } from 'vitest';
import {
  COACH_STEPS,
  INITIAL_ONBOARDING,
  ONBOARDING_VERSION,
  createOnboardingRecord,
  isOnboardingRecord,
  isOnboardingSeen,
  onboardingReducer,
} from './onboarding.js';

describe('onboarding record', () => {
  it('is unseen for missing, malformed or foreign values', () => {
    for (const value of [
      null,
      undefined,
      'yes',
      1,
      {},
      { version: '1', outcome: 'completed' },
      { version: 1, outcome: 'maybe' },
    ]) {
      expect(isOnboardingSeen(value)).toBe(false);
    }
  });

  it('is seen after completing or skipping the current version', () => {
    expect(isOnboardingSeen(createOnboardingRecord('completed'))).toBe(true);
    expect(isOnboardingSeen(createOnboardingRecord('skipped'))).toBe(true);
    expect(createOnboardingRecord('skipped')).toEqual({
      version: ONBOARDING_VERSION,
      outcome: 'skipped',
    });
  });

  it('coerces an unknown outcome to completed', () => {
    expect(createOnboardingRecord('weird').outcome).toBe('completed');
  });

  it('shows the tour again for an older version', () => {
    expect(isOnboardingSeen({ version: ONBOARDING_VERSION - 1, outcome: 'completed' })).toBe(false);
  });

  it('validates stored records', () => {
    expect(isOnboardingRecord(createOnboardingRecord())).toBe(true);
    expect(isOnboardingRecord('{"version":1}')).toBe(false);
  });
});

describe('onboardingReducer', () => {
  it('has three steps aimed at library, canvas and export', () => {
    expect(COACH_STEPS.map((s) => s.target)).toEqual(['library', 'canvas', 'export']);
  });

  it('walks forward and finishes after the last step', () => {
    let state = onboardingReducer(INITIAL_ONBOARDING, { type: 'start' });
    expect(state).toEqual({ active: true, index: 0 });
    state = onboardingReducer(state, { type: 'next' });
    state = onboardingReducer(state, { type: 'next' });
    expect(state.index).toBe(2);
    state = onboardingReducer(state, { type: 'next' });
    expect(state.active).toBe(false);
  });

  it('goes back but not before the first step', () => {
    const first = onboardingReducer(INITIAL_ONBOARDING, { type: 'start' });
    expect(onboardingReducer(first, { type: 'back' })).toBe(first);
    const second = onboardingReducer(first, { type: 'next' });
    expect(onboardingReducer(second, { type: 'back' }).index).toBe(0);
  });

  it('ignores actions when inactive and unknown actions', () => {
    expect(onboardingReducer(INITIAL_ONBOARDING, { type: 'next' })).toBe(INITIAL_ONBOARDING);
    expect(onboardingReducer(INITIAL_ONBOARDING, { type: 'finish' })).toBe(INITIAL_ONBOARDING);
    expect(onboardingReducer(INITIAL_ONBOARDING, { type: 'bogus' })).toBe(INITIAL_ONBOARDING);
  });

  it('skip (finish) closes from any step', () => {
    const second = onboardingReducer(onboardingReducer(INITIAL_ONBOARDING, { type: 'start' }), {
      type: 'next',
    });
    expect(onboardingReducer(second, { type: 'finish' })).toEqual({ active: false, index: 0 });
  });
});
