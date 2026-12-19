import { useCallback } from 'react';
import { STORAGE_KEYS } from '@/constants';
import { useLocalStorageState } from '@/hooks';
import { normalizeHex } from './colorMath.js';

export const RECENT_COLORS_LIMIT = 10;

const isColorList = (value) => Array.isArray(value) && value.length <= 50 && value.every((item) => normalizeHex(item) === item);

/**
 * Most recently committed colours, newest first, shared by every picker and
 * across tabs.
 * @returns {[string[], (hex: string) => void]}
 */
export function useRecentColors() {
  const [recent, setRecent] = useLocalStorageState(STORAGE_KEYS.recentColors, [], { validate: isColorList });
  const remember = useCallback(
    (hex) => {
      const color = normalizeHex(hex);
      if (!color) return;
      setRecent((list) => [color, ...(Array.isArray(list) ? list : []).filter((item) => item !== color)].slice(0, RECENT_COLORS_LIMIT));
    },
    [setRecent],
  );
  return [recent, remember];
}
