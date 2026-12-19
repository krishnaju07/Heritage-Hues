import { describe, expect, it } from 'vitest';
import { reorderKeyStep, sameOrder } from './reorder.js';

const start = { order: ['a', 'b', 'c', 'd'], liftedId: null, origin: null };

describe('reorderKeyStep', () => {
  it('ignores arrows until an item is lifted', () => {
    expect(reorderKeyStep(start, 'b', 'ArrowDown')).toMatchObject({
      effect: null,
      handled: false,
      state: start,
    });
  });

  it('lifts, moves and drops with Space and arrows', () => {
    let step = reorderKeyStep(start, 'b', ' ');
    expect(step.effect).toBe('lift');
    step = reorderKeyStep(step.state, 'b', 'ArrowDown');
    expect(step).toMatchObject({ effect: 'move', handled: true });
    expect(step.state.order).toEqual(['a', 'c', 'b', 'd']);
    step = reorderKeyStep(step.state, 'b', 'ArrowRight');
    expect(step.state.order).toEqual(['a', 'c', 'd', 'b']);
    step = reorderKeyStep(step.state, 'b', 'Enter');
    expect(step.effect).toBe('drop');
    expect(step.state).toEqual({ order: ['a', 'c', 'd', 'b'], liftedId: null, origin: null });
  });

  it('stops at the ends but still handles the key', () => {
    const lifted = reorderKeyStep(start, 'a', ' ').state;
    expect(reorderKeyStep(lifted, 'a', 'ArrowUp')).toMatchObject({ effect: null, handled: true });
  });

  it('jumps with Home and End', () => {
    const lifted = reorderKeyStep(start, 'c', ' ').state;
    expect(reorderKeyStep(lifted, 'c', 'Home').state.order).toEqual(['c', 'a', 'b', 'd']);
    expect(reorderKeyStep(lifted, 'c', 'End').state.order).toEqual(['a', 'b', 'd', 'c']);
  });

  it('restores the original order on Escape', () => {
    let state = reorderKeyStep(start, 'a', ' ').state;
    state = reorderKeyStep(state, 'a', 'ArrowDown').state;
    const step = reorderKeyStep(state, 'a', 'Escape');
    expect(step.effect).toBe('cancel');
    expect(step.state).toEqual(start);
  });

  it('only reacts on the lifted item for arrows', () => {
    const lifted = reorderKeyStep(start, 'a', ' ').state;
    expect(reorderKeyStep(lifted, 'b', 'ArrowDown').handled).toBe(false);
  });
});

describe('sameOrder', () => {
  it('compares ordered id lists', () => {
    expect(sameOrder(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameOrder(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(sameOrder(['a'], ['a', 'b'])).toBe(false);
  });
});
