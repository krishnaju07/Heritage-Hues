/*
 * First-visit coach marks. Three short steps anchored to elements carrying
 * data-coach="<target>"; the "seen" record lives in localStorage under
 * STORAGE_KEYS.onboarding so returning visitors are never interrupted again.
 */

/** Bump when the steps change enough to be worth showing again. */
export const ONBOARDING_VERSION = 1;

/**
 * @typedef {object} CoachStep
 * @property {string} id
 * @property {string} target       data-coach value of the element the step points at
 * @property {string} title
 * @property {string} body
 * @property {string} [libraryTab] editorStore.libraryTab the step opens (frame building blocks)
 */

/** @type {readonly CoachStep[]} */
export const COACH_STEPS = Object.freeze([
  {
    id: 'motif',
    target: 'library',
    title: 'Pick a motif',
    body: 'Browse Ajrakh, Kalamkari, florals and more. Drag a motif onto the garment, or press it to place it at the centre.',
  },
  {
    id: 'region',
    target: 'canvas',
    title: 'Colour a region',
    body: 'Click any part of the garment, a sleeve, the yoke or the body, then choose its colour and print on the right.',
  },
  {
    id: 'keep',
    target: 'export',
    title: 'Keep it',
    body: 'Happy with it? Keep & export turns your design into a bookmark, postcard, wallpaper and more, free.',
  },
]);

/** Where the frame studio's tour is remembered (its own record: the garment tour is a different one). */
export const FRAME_ONBOARDING_KEY = 'hues:frame-onboarding-seen';

/*
 * Frame studio tour (docs/EXPERIENCE.md §0): the five creative building blocks,
 * each with the client's exact title and description, pointing at its rail
 * button and opening its panel. Library tabs follow components/library/frame.
 */
/** @type {readonly CoachStep[]} */
export const FRAME_COACH_STEPS = Object.freeze([
  { id: 'motifs', title: 'Motifs', body: 'Choose individual floral, geometric and heritage-inspired elements.', libraryTab: 'ajrakh' },
  { id: 'colours', title: 'Colour stories', body: 'Experiment with indigo, ochre, terracotta and other palettes.', libraryTab: 'textures' },
  { id: 'borders', title: 'Borders', body: 'Add, remove or replace decorative borders.', libraryTab: 'borders' },
  { id: 'prints', title: 'Prints', body: 'Mix and match different patterns.', libraryTab: 'prints' },
  { id: 'composition', title: 'Composition', body: 'Arrange elements and see your interpretation come alive.', libraryTab: 'uploads' },
].map((step) => Object.freeze({ ...step, target: `rail-${step.id}` })));

/** @typedef {{ version: number, outcome: 'completed'|'skipped' }} OnboardingRecord */

/** Validator for the stored record (useLocalStorageState `validate`). */
export function isOnboardingRecord(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    Number.isInteger(value.version) &&
    (value.outcome === 'completed' || value.outcome === 'skipped')
  );
}

/** Has this visitor finished or skipped the current version of the tour? */
export function isOnboardingSeen(record) {
  return isOnboardingRecord(record) && record.version >= ONBOARDING_VERSION;
}

/**
 * Record stored under STORAGE_KEYS.onboarding when the tour ends.
 * @param {'completed'|'skipped'} [outcome]
 * @returns {OnboardingRecord}
 */
export function createOnboardingRecord(outcome = 'completed') {
  return { version: ONBOARDING_VERSION, outcome: outcome === 'skipped' ? 'skipped' : 'completed' };
}

/** @typedef {{ active: boolean, index: number }} OnboardingState */

export const INITIAL_ONBOARDING = Object.freeze({ active: false, index: 0 });

/**
 * Tour state machine.
 * Actions: { type: 'start' } · { type: 'next' } · { type: 'back' } · { type: 'finish' }
 * @param {OnboardingState} state
 * @param {{ type: string }} action
 * @param {number} [stepCount]
 * @returns {OnboardingState}
 */
export function onboardingReducer(state, action, stepCount = COACH_STEPS.length) {
  switch (action.type) {
    case 'start':
      return { active: true, index: 0 };
    case 'next':
      if (!state.active) return state;
      return state.index + 1 >= stepCount
        ? { active: false, index: 0 }
        : { active: true, index: state.index + 1 };
    case 'back':
      if (!state.active || state.index === 0) return state;
      return { active: true, index: state.index - 1 };
    case 'finish':
      return state.active ? { active: false, index: 0 } : state;
    default:
      return state;
  }
}
