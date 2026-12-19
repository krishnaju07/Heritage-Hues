import { describe, expect, it } from 'vitest';
import {
  SLIDE_MS,
  STEPS,
  createSlideshowState,
  isAutoAdvancing,
  isCycleComplete,
  slideshowReducer,
} from './slideshowState.js';

const run = (state, ...actions) => actions.reduce(slideshowReducer, state);
const ticks = (n) => Array.from({ length: n }, () => ({ type: 'tick' }));

describe('createSlideshowState', () => {
  it('starts on the first slide, playing, with that slide seen', () => {
    const s = createSlideshowState({ count: 4 });
    expect(s).toMatchObject({ count: 4, index: 0, step: STEPS.show, playing: true, holds: [], asked: false, moved: false });
    expect(s.seen).toEqual([true, false, false, false]);
    expect(isAutoAdvancing(s)).toBe(true);
    expect(SLIDE_MS).toBe(4500);
  });

  it('starts paused for reduced motion and never plays a single slide', () => {
    expect(createSlideshowState({ count: 4, autoplay: false }).playing).toBe(false);
    expect(createSlideshowState({ count: 1 }).playing).toBe(false);
    expect(isAutoAdvancing(createSlideshowState({ count: 1 }))).toBe(false);
  });

  it('accepts a known starting step and wraps a starting index', () => {
    expect(createSlideshowState({ count: 3, step: 'choose' }).step).toBe(STEPS.choose);
    expect(createSlideshowState({ count: 3, step: 'nonsense' }).step).toBe(STEPS.show);
    expect(createSlideshowState({ count: 3, index: 4 }).index).toBe(1);
    expect(createSlideshowState({ count: 0 })).toMatchObject({ count: 0, index: 0, playing: false });
  });
});

describe('advancing', () => {
  it('advances one slide per tick and marks it seen', () => {
    const s = run(createSlideshowState({ count: 4 }), ...ticks(2));
    expect(s.index).toBe(2);
    expect(s.seen).toEqual([true, true, true, false]);
  });

  it('next and previous wrap around both ends', () => {
    const start = createSlideshowState({ count: 3 });
    expect(run(start, { type: 'previous' }).index).toBe(2);
    expect(run(start, { type: 'next' }, { type: 'next' }, { type: 'next' }).index).toBe(0);
    expect(run(start, { type: 'goTo', index: 5 }).index).toBe(2);
    expect(run(start, { type: 'goTo', index: 'x' })).toBe(start);
  });

  it('returns the same state for a no-op', () => {
    const start = createSlideshowState({ count: 3 });
    expect(slideshowReducer(start, { type: 'goTo', index: 0 })).toBe(start);
    expect(slideshowReducer(start, { type: 'unknown' })).toBe(start);
    expect(slideshowReducer(start, { type: 'play' })).toBe(start);
  });
});

describe('pausing', () => {
  it('a hold stops ticks until every hold is released', () => {
    const held = run(createSlideshowState({ count: 4 }), { type: 'hold', reason: 'hover' }, { type: 'hold', reason: 'focus' });
    expect(isAutoAdvancing(held)).toBe(false);
    expect(run(held, { type: 'tick' }).index).toBe(0);
    const half = run(held, { type: 'release', reason: 'hover' });
    expect(run(half, { type: 'tick' }).index).toBe(0);
    const free = run(half, { type: 'release', reason: 'focus' }, { type: 'tick' });
    expect(free.index).toBe(1);
  });

  it('ignores unknown hold reasons and repeated holds', () => {
    const start = createSlideshowState({ count: 4 });
    expect(slideshowReducer(start, { type: 'hold', reason: 'sneeze' })).toBe(start);
    const once = slideshowReducer(start, { type: 'hold', reason: 'touch' });
    expect(slideshowReducer(once, { type: 'hold', reason: 'touch' })).toBe(once);
  });

  it('pause is the visitor’s switch: ticks stop, manual controls still move', () => {
    const paused = run(createSlideshowState({ count: 4 }), { type: 'pause' });
    expect(run(paused, { type: 'tick' }).index).toBe(0);
    expect(run(paused, { type: 'next' }).index).toBe(1);
    expect(run(paused, { type: 'play' }, { type: 'tick' }).index).toBe(1);
  });

  it('Play starts the show although focus is on its button; other holds stay', () => {
    const focused = run(createSlideshowState({ count: 4, autoplay: false }), { type: 'hold', reason: 'focus' });
    expect(run(focused, { type: 'play' }, { type: 'tick' }).index).toBe(1);
    const hovered = run(focused, { type: 'hold', reason: 'hover' }, { type: 'play' });
    expect(hovered.holds).toEqual(['hover']);
  });
});

describe('one full cycle → the question', () => {
  it('asks after every slide has been on screen for its full time', () => {
    const start = createSlideshowState({ count: 3 });
    const last = run(start, ...ticks(2));
    expect(last).toMatchObject({ index: 2, step: STEPS.show });
    expect(isCycleComplete(last)).toBe(true);
    const asked = run(last, { type: 'tick' });
    expect(asked).toMatchObject({ step: STEPS.ask, asked: true, index: 0 });
  });

  it('counts slides seen by manual browsing, but only a tick asks', () => {
    const browsed = run(createSlideshowState({ count: 3 }), { type: 'next' }, { type: 'next' }, { type: 'next' });
    expect(browsed).toMatchObject({ step: STEPS.show, index: 0 });
    expect(run(browsed, { type: 'tick' }).step).toBe(STEPS.ask);
  });

  it('does not ask before the cycle is complete, after a jump', () => {
    const jumped = run(createSlideshowState({ count: 4 }), { type: 'goTo', index: 3 }, { type: 'tick' });
    expect(jumped).toMatchObject({ step: STEPS.show, index: 0 });
  });

  it('asks only once per visit: "Keep looking" resumes on the next slide', () => {
    const asked = run(createSlideshowState({ count: 2 }), ...ticks(2));
    expect(asked.step).toBe(STEPS.ask);
    const back = run(asked, { type: 'return' });
    expect(back).toMatchObject({ step: STEPS.show, index: 0 });
    expect(run(back, ...ticks(4))).toMatchObject({ step: STEPS.show, index: 0 });
  });

  it('never advances behind the question or the frame chooser', () => {
    const asking = run(createSlideshowState({ count: 3 }), { type: 'ask' });
    expect(run(asking, { type: 'tick' }, { type: 'next' })).toMatchObject({ index: 0, step: STEPS.ask });
    expect(run(asking, { type: 'choose' }, { type: 'tick' })).toMatchObject({ index: 0, step: STEPS.choose });
  });
});

describe('steps', () => {
  it('ask works from the show only; choose and return from anywhere', () => {
    const start = createSlideshowState({ count: 3 });
    expect(run(start, { type: 'ask' }).step).toBe(STEPS.ask);
    expect(run(start, { type: 'choose' }, { type: 'ask' }).step).toBe(STEPS.choose);
    expect(run(start, { type: 'ask' }, { type: 'choose' }, { type: 'return' }).step).toBe(STEPS.show);
  });

  it('records that the visitor moved between steps (later steps take focus)', () => {
    const start = createSlideshowState({ count: 2, step: 'choose' });
    expect(slideshowReducer(start, { type: 'choose' }).moved).toBe(false);
    expect(run(start, { type: 'return' }).moved).toBe(true);
  });

  it('back is one step: chooser → question → show', () => {
    const choosing = createSlideshowState({ count: 3, step: 'choose' });
    const asking = slideshowReducer(choosing, { type: 'back' });
    expect(asking.step).toBe(STEPS.ask);
    expect(slideshowReducer(asking, { type: 'back' }).step).toBe(STEPS.show);
    const showing = createSlideshowState({ count: 3 });
    expect(slideshowReducer(showing, { type: 'back' })).toBe(showing);
  });

  it('enter goes to a known step (links into the open page)', () => {
    const start = createSlideshowState({ count: 3 });
    expect(slideshowReducer(start, { type: 'enter', step: 'choose' }).step).toBe(STEPS.choose);
    expect(slideshowReducer(start, { type: 'enter', step: 'attic' })).toBe(start);
  });

  it('opening at the question or the chooser counts as asked', () => {
    expect(createSlideshowState({ count: 2, step: 'ask' }).asked).toBe(true);
    expect(createSlideshowState({ count: 2, step: 'choose' }).asked).toBe(true);
    const fromQuestion = run(createSlideshowState({ count: 2, step: 'ask' }), { type: 'return' }, ...ticks(4));
    expect(fromQuestion.step).toBe(STEPS.show);
  });

  it('a visitor who asked or skipped to the frames is never asked by the timer', () => {
    const start = createSlideshowState({ count: 2 });
    expect(run(start, { type: 'ask' }, { type: 'return' }).asked).toBe(true);
    expect(run(start, { type: 'choose' }, { type: 'return' }).asked).toBe(true);
  });

  it('leaving the show drops pointer and focus holds but keeps the hidden-tab hold', () => {
    const held = run(
      createSlideshowState({ count: 3 }),
      { type: 'hold', reason: 'hover' },
      { type: 'hold', reason: 'focus' },
      { type: 'hold', reason: 'hidden' },
    );
    const back = run(held, { type: 'ask' }, { type: 'return' });
    expect(back.holds).toEqual(['hidden']);
    expect(isAutoAdvancing(run(back, { type: 'release', reason: 'hidden' }))).toBe(true);
  });
});
