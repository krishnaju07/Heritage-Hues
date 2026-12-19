import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scheduleIdle } from './idle.js';

describe('scheduleIdle', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    delete window.requestIdleCallback;
    delete window.cancelIdleCallback;
  });

  it('waits for the delay, then for idle time', () => {
    const idle = [];
    window.requestIdleCallback = vi.fn((fn, options) => {
      idle.push({ fn, options });
      return idle.length;
    });
    window.cancelIdleCallback = vi.fn();
    const callback = vi.fn();
    scheduleIdle(callback, { delay: 500, timeout: 3000 });
    vi.advanceTimersByTime(499);
    expect(window.requestIdleCallback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(idle[0].options).toEqual({ timeout: 3000 });
    expect(callback).not.toHaveBeenCalled();
    idle[0].fn();
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('cancels before the delay ends', () => {
    window.requestIdleCallback = vi.fn(() => 1);
    window.cancelIdleCallback = vi.fn();
    const cancel = scheduleIdle(vi.fn(), { delay: 200 });
    cancel();
    vi.advanceTimersByTime(1000);
    expect(window.requestIdleCallback).not.toHaveBeenCalled();
  });

  it('cancels a pending idle request', () => {
    window.requestIdleCallback = vi.fn(() => 7);
    window.cancelIdleCallback = vi.fn();
    const cancel = scheduleIdle(vi.fn(), { delay: 0 });
    vi.advanceTimersByTime(0);
    cancel();
    expect(window.cancelIdleCallback).toHaveBeenCalledWith(7);
  });

  it('falls back to the timer without requestIdleCallback', () => {
    const callback = vi.fn();
    scheduleIdle(callback, { delay: 300 });
    vi.advanceTimersByTime(300);
    expect(callback).toHaveBeenCalledTimes(1);
  });
});
