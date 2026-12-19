import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useUserResting } from './useUserResting.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let isResting = null;
let root = null;
let container = null;
let now = 10_000;

function Probe() {
  isResting = useUserResting();
  return null;
}

const fire = (type, pointerId = 1) => {
  const event = new Event(type);
  Object.defineProperty(event, 'pointerId', { value: pointerId });
  window.dispatchEvent(event);
};

describe('useUserResting', () => {
  beforeEach(() => {
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    container = document.createElement('div');
    root = createRoot(container);
    act(() => root.render(createElement(Probe)));
  });
  afterEach(() => {
    act(() => root.unmount());
    vi.restoreAllMocks();
  });

  it('counts no input yet as rest', () => {
    expect(isResting(1200)).toBe(true);
  });

  it('is busy for the quiet time after any input', () => {
    fire('wheel');
    now += 1000;
    expect(isResting(1200)).toBe(false);
    now += 200;
    expect(isResting(1200)).toBe(true);
  });

  it('is busy while a pointer is held, however long', () => {
    fire('pointerdown', 4);
    now += 5000;
    expect(isResting(1200)).toBe(false);
    fire('pointerup', 4);
    now += 1200;
    expect(isResting(1200)).toBe(true);
  });

  it('forgets held pointers when the window loses focus', () => {
    fire('pointerdown', 2);
    window.dispatchEvent(new Event('blur'));
    now += 1200;
    expect(isResting(1200)).toBe(true);
  });

  it('stops listening once unmounted', () => {
    const resting = isResting;
    act(() => root.unmount());
    fire('pointerdown', 9);
    now += 1200;
    expect(resting(1200)).toBe(true);
    root = createRoot(container);
    act(() => root.render(createElement(Probe)));
  });
});
