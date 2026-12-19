import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, renderHook } from '@/components/common/internal/testing.jsx';
import { debounce, useDebouncedCallback } from './useDebouncedCallback.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('debounce', () => {
  it('calls once with the latest arguments after the pause', () => {
    const fn = vi.fn();
    const save = debounce(fn, 800);
    save('a');
    vi.advanceTimersByTime(500);
    save('b');
    vi.advanceTimersByTime(799);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('b');
  });

  it('flushes and cancels', () => {
    const fn = vi.fn();
    const save = debounce(fn, 100);
    save(1);
    expect(save.pending()).toBe(true);
    save.flush();
    expect(fn).toHaveBeenCalledWith(1);
    expect(save.pending()).toBe(false);
    save(2);
    save.cancel();
    vi.advanceTimersByTime(200);
    expect(fn).toHaveBeenCalledTimes(1);
    save.flush();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('honours maxWait during a continuous stream of calls', () => {
    const fn = vi.fn();
    const save = debounce(fn, 100, { maxWait: 250 });
    for (let t = 0; t < 300; t += 50) {
      save(t);
      vi.advanceTimersByTime(50);
    }
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('useDebouncedCallback', () => {
  it('keeps a stable identity and calls the latest function', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook(({ fn }) => useDebouncedCallback(fn, 300), { initialProps: { fn: first } });
    const debounced = result.current;
    rerender({ fn: second });
    expect(result.current).toBe(debounced);
    result.current('x');
    vi.advanceTimersByTime(300);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('x');
  });

  it('cancels on unmount by default', () => {
    const fn = vi.fn();
    const { result, unmount } = renderHook(() => useDebouncedCallback(fn, 300));
    result.current('lost');
    unmount();
    vi.advanceTimersByTime(500);
    expect(fn).not.toHaveBeenCalled();
  });

  it('flushes on unmount when asked', () => {
    const fn = vi.fn();
    const { result, unmount } = renderHook(() => useDebouncedCallback(fn, 300, { flushOnUnmount: true }));
    result.current('kept');
    unmount();
    expect(fn).toHaveBeenCalledWith('kept');
  });
});
