import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, renderHook } from '@/components/common/internal/testing.jsx';
import { useControllableState } from './useControllableState.js';

afterEach(cleanup);

describe('useControllableState', () => {
  it('works uncontrolled from defaultValue', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useControllableState({ defaultValue: 1, onChange }));
    expect(result.current[0]).toBe(1);
    act(() => result.current[1](2));
    expect(result.current[0]).toBe(2);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('follows the value prop when controlled', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook((props) => useControllableState(props), { initialProps: { value: 'front', onChange } });
    act(() => result.current[1]('back'));
    // The parent has not accepted the change yet.
    expect(result.current[0]).toBe('front');
    expect(onChange).toHaveBeenCalledWith('back');
    rerender({ value: 'back', onChange });
    expect(result.current[0]).toBe('back');
  });

  it('chains updaters inside one event and skips no-op changes', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useControllableState({ defaultValue: 0, onChange }));
    act(() => {
      result.current[1]((n) => n + 1);
      result.current[1]((n) => n + 1);
    });
    expect(result.current[0]).toBe(2);
    expect(onChange.mock.calls).toEqual([[1], [2]]);
    act(() => result.current[1](2));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('stores function values instead of calling them', () => {
    const { result } = renderHook(() => useControllableState({ defaultValue: null }));
    const renderer = () => 'tile';
    act(() => result.current[1](() => renderer));
    expect(result.current[0]).toBe(renderer);
  });
});
