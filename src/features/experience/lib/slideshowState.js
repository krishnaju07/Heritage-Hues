/*
 * The visitor flow as one pure state machine (docs/EXPERIENCE.md §1): the slideshow
 * ("show"), the question ("ask") and the frame chooser ("choose"). React holds it in
 * useReducer; timers, keys and the URL only dispatch actions, so every rule lives here.
 *
 * Rules
 * - Autoplay advances one slide per TICK while the show is running: step "show", playing,
 *   no holds, more than one slide.
 * - Holds pause it while the visitor is looking closely: pointer over the plate ("hover"),
 *   focus inside the slideshow ("focus"), a finger on the screen ("touch") or a hidden
 *   tab ("hidden"). Pause/Play is the visitor's own switch and is kept apart from holds;
 *   pressing Play lifts the focus hold its own button just set.
 * - One full cycle = every slide has been on screen. The first TICK after that asks the
 *   question, once per visit; manual browsing never interrupts with it.
 * - Next / previous / go-to wrap around and count as seen. They work only on the show.
 * - Back (Escape) is one step back: chooser → question → show. Opening anywhere but the show
 *   counts as asked: the visitor has met the question already.
 * - Leaving the show drops the pointer and focus holds: the elements that set them are
 *   gone, so their release events never come.
 */

/** Time each slide stays on screen while autoplaying (docs/EXPERIENCE.md §1.1). */
export const SLIDE_MS = 4500;

export const STEPS = Object.freeze({ show: 'show', ask: 'ask', choose: 'choose' });
export const HOLD_REASONS = Object.freeze(['hover', 'focus', 'touch', 'hidden']);

/** Holds that belong to elements of the slideshow step (released when it unmounts). */
const STEP_HOLDS = new Set(['hover', 'focus', 'touch']);
const STEP_IDS = new Set(Object.values(STEPS));

const wrap = (index, count) => ((index % count) + count) % count;

function markSeen(seen, index) {
  if (seen[index]) return seen;
  const next = [...seen];
  next[index] = true;
  return next;
}

/**
 * @param {{ count: number, autoplay?: boolean, step?: string, index?: number }} options
 *   autoplay false for reduced motion: the show starts paused with manual controls.
 */
export function createSlideshowState({ count, autoplay = true, step = STEPS.show, index = 0 }) {
  const total = Math.max(0, Math.floor(Number(count) || 0));
  const start = total ? wrap(Math.floor(Number(index) || 0), total) : 0;
  const first = STEP_IDS.has(step) ? step : STEPS.show;
  return {
    count: total,
    index: start,
    step: first,
    playing: Boolean(autoplay) && total > 1,
    holds: [],
    seen: markSeen(Array(total).fill(false), start),
    asked: first !== STEPS.show,
    // The visitor has changed step at least once: from then on each step takes focus on entry.
    moved: false,
  };
}

/** True while autoplay should be counting down to the next slide. */
export function isAutoAdvancing(state) {
  return state.step === STEPS.show && state.playing && state.holds.length === 0 && state.count > 1;
}

/** Every slide has been on screen at least once. */
export const isCycleComplete = (state) => state.count > 0 && state.seen.every(Boolean);

function goTo(state, index) {
  if (state.step !== STEPS.show || state.count === 0) return state;
  const next = wrap(index, state.count);
  if (next === state.index) return state;
  return { ...state, index: next, seen: markSeen(state.seen, next) };
}

function toStep(state, step) {
  if (state.step === step) return state;
  const holds = state.holds.filter((reason) => !STEP_HOLDS.has(reason));
  return {
    ...state,
    step,
    holds: holds.length === state.holds.length ? state.holds : holds,
    // Asking (or skipping straight to the frames) counts: the show never asks again.
    asked: state.asked || step !== STEPS.show,
    moved: true,
  };
}

function tick(state) {
  if (!isAutoAdvancing(state)) return state;
  const next = wrap(state.index + 1, state.count);
  if (!state.asked && isCycleComplete(state)) {
    // The question replaces the slide change; "Keep looking" resumes on the next slide.
    return { ...toStep(state, STEPS.ask), index: next, seen: markSeen(state.seen, next) };
  }
  return { ...state, index: next, seen: markSeen(state.seen, next) };
}

function hold(state, reason, on) {
  if (!HOLD_REASONS.includes(reason)) return state;
  const has = state.holds.includes(reason);
  if (on === has) return state;
  return { ...state, holds: on ? [...state.holds, reason] : state.holds.filter((r) => r !== reason) };
}

/**
 * @param {ReturnType<typeof createSlideshowState>} state
 * @param {{ type: string, index?: number, reason?: string, step?: string }} action
 */
export function slideshowReducer(state, action) {
  switch (action?.type) {
    case 'tick':
      return tick(state);
    case 'next':
      return goTo(state, state.index + 1);
    case 'previous':
      return goTo(state, state.index - 1);
    case 'goTo':
      return Number.isInteger(action.index) ? goTo(state, action.index) : state;
    case 'play':
      // An explicit Play starts the show even though focus sits on the Play button (WAI-ARIA
      // carousel pattern); moving focus to another control holds it again.
      return state.playing || state.count < 2 ? state : { ...hold(state, 'focus', false), playing: true };
    case 'pause':
      return state.playing ? { ...state, playing: false } : state;
    case 'hold':
      return hold(state, action.reason, true);
    case 'release':
      return hold(state, action.reason, false);
    case 'ask':
      return state.step === STEPS.show ? toStep(state, STEPS.ask) : state;
    case 'choose':
      return toStep(state, STEPS.choose);
    case 'return':
      return toStep(state, STEPS.show);
    case 'back':
      if (state.step === STEPS.choose) return toStep(state, STEPS.ask);
      return state.step === STEPS.ask ? toStep(state, STEPS.show) : state;
    case 'enter':
      return STEP_IDS.has(action.step) ? toStep(state, action.step) : state;
    default:
      return state;
  }
}
