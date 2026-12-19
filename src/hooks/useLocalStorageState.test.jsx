import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, renderHook } from '@/components/common/internal/testing.jsx';
import { useLocalStorageState } from './useLocalStorageState.js';

const KEY = 'hues:test-state';
const isList = (value) => Array.isArray(value) && value.every((item) => typeof item === 'string');

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe('useLocalStorageState', () => {
  it('returns the initial value and persists JSON', () => {
    const { result } = renderHook(() => useLocalStorageState(KEY, ['#a8823f']));
    expect(result.current[0]).toEqual(['#a8823f']);
    act(() => result.current[1]((list) => ['#6b1e2e', ...list]));
    expect(result.current[0]).toEqual(['#6b1e2e', '#a8823f']);
    expect(JSON.parse(window.localStorage.getItem(KEY))).toEqual(['#6b1e2e', '#a8823f']);
  });

  it('falls back to the initial value for corrupt or invalid data', () => {
    window.localStorage.setItem(KEY, '{not json');
    const corrupt = renderHook(() => useLocalStorageState(KEY, [], { validate: isList }));
    expect(corrupt.result.current[0]).toEqual([]);
    corrupt.unmount();
    window.localStorage.setItem(KEY, JSON.stringify([1, 2]));
    const invalid = renderHook(() => useLocalStorageState(KEY, ['ok'], { validate: isList }));
    expect(invalid.result.current[0]).toEqual(['ok']);
  });

  it('keeps hook instances with the same key in sync', () => {
    const a = renderHook(() => useLocalStorageState(KEY, 'light'));
    const b = renderHook(() => useLocalStorageState(KEY, 'light'));
    act(() => a.result.current[1]('dark'));
    expect(b.result.current[0]).toBe('dark');
    act(() => b.result.current[2]());
    expect(a.result.current[0]).toBe('light');
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it('follows changes made in other tabs', () => {
    const { result } = renderHook(() => useLocalStorageState(KEY, 'system'));
    act(() => {
      window.localStorage.setItem(KEY, JSON.stringify('dark'));
      window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    });
    expect(result.current[0]).toBe('dark');
  });

  it('rejects an empty key', () => {
    expect(() => renderHook(() => useLocalStorageState('', 1))).toThrow();
  });
});
