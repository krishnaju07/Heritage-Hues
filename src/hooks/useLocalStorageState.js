import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react';
import { reportError } from '@/utils';
import { useLatest } from './useLatest.js';

/*
 * localStorage can be missing or throw (private mode, sandboxed frames, quota).
 * Values then live in memory for this tab so the UI keeps working; the failure
 * is reported once per key for developers.
 */
const memoryStore = new Map();
const listeners = new Map();
const reportedKeys = new Set();

function getStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch (error) {
    reportOnce('access', error);
    return null;
  }
}

function reportOnce(key, error) {
  if (reportedKeys.has(key)) return;
  reportedKeys.add(key);
  reportError(error, `localStorage unavailable (${key}); using memory`);
}

/** Raw string for a key, or null. */
export function readStorageValue(key) {
  if (memoryStore.has(key)) return memoryStore.get(key);
  const storage = getStorage();
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch (error) {
    reportOnce(key, error);
    return null;
  }
}

function writeStorageValue(key, raw) {
  const storage = getStorage();
  try {
    if (!storage) throw new Error('localStorage is not available');
    if (raw === null) storage.removeItem(key);
    else storage.setItem(key, raw);
    memoryStore.delete(key);
  } catch (error) {
    reportOnce(key, error);
    if (raw === null) memoryStore.delete(key);
    else memoryStore.set(key, raw);
  }
  // Same-tab subscribers (the native storage event only reaches other tabs).
  listeners.get(key)?.forEach((notify) => notify());
}

function subscribeToKey(key, notify) {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(notify);
  // Other tabs: the native storage event (key === null means storage.clear()).
  const onStorage = (event) => {
    if (event.key === key || event.key === null) notify();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    set.delete(notify);
    window.removeEventListener('storage', onStorage);
  };
}

/**
 * JSON state persisted in localStorage, shared by every hook instance with the
 * same key (same tab and other tabs).
 *
 * @template T
 * @param {string} key storage key, e.g. STORAGE_KEYS.theme
 * @param {T | (() => T)} initialValue used when nothing is stored, or the stored value is invalid
 * @param {{ validate?: (value: unknown) => boolean }} [options] reject malformed stored data
 * @returns {[T, (next: T | ((previous: T) => T)) => void, () => void]} value, setter, remove
 */
export function useLocalStorageState(key, initialValue, { validate } = {}) {
  if (typeof key !== 'string' || !key) throw new TypeError('useLocalStorageState: key must be a non-empty string');
  const initialRef = useRef(null);
  if (initialRef.current === null) {
    initialRef.current = { value: typeof initialValue === 'function' ? initialValue() : initialValue };
  }
  const validateRef = useLatest(validate);

  const subscribe = useCallback((notify) => subscribeToKey(key, notify), [key]);
  const raw = useSyncExternalStore(
    subscribe,
    () => readStorageValue(key),
    () => null,
  );

  const parse = useCallback(
    (text) => {
      if (text === null) return initialRef.current.value;
      try {
        const parsed = JSON.parse(text);
        const check = validateRef.current;
        return !check || check(parsed) ? parsed : initialRef.current.value;
      } catch {
        // Corrupt or foreign data under our key: fall back to the initial value.
        return initialRef.current.value;
      }
    },
    [validateRef],
  );

  const value = useMemo(() => parse(raw), [parse, raw]);

  const setValue = useCallback(
    (next) => {
      const previous = parse(readStorageValue(key));
      const resolved = typeof next === 'function' ? next(previous) : next;
      if (resolved === undefined) {
        writeStorageValue(key, null);
        return;
      }
      writeStorageValue(key, JSON.stringify(resolved));
    },
    [key, parse],
  );

  const remove = useCallback(() => writeStorageValue(key, null), [key]);

  return [value, setValue, remove];
}
