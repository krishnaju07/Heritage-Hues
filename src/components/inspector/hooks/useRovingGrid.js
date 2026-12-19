import { useCallback, useState } from 'react';

/**
 * Roving tab stop for a grid of buttons: one Tab stop for the whole grid,
 * arrow keys move between cells, Home / End jump to the ends.
 * @param {number} count     number of cells
 * @param {number} columns
 * @param {number} [initialIndex]
 * @returns {{ getCellProps: (index: number) => object, activeIndex: number }}
 */
export function useRovingGrid(count, columns, initialIndex = 0) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const current = Math.min(Math.max(activeIndex, 0), Math.max(count - 1, 0));

  const onKeyDown = useCallback(
    (event) => {
      const moves = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: columns,
        ArrowUp: -columns,
        Home: -Infinity,
        End: Infinity,
      };
      if (!(event.key in moves)) return;
      event.preventDefault();
      const delta = moves[event.key];
      const next = Math.min(count - 1, Math.max(0, delta === Infinity ? count - 1 : delta === -Infinity ? 0 : current + delta));
      setActiveIndex(next);
      const grid = event.currentTarget.closest('[data-roving-grid]');
      grid?.querySelector(`[data-roving-index="${next}"]`)?.focus();
    },
    [columns, count, current],
  );

  const getCellProps = useCallback(
    (index) => ({
      tabIndex: index === current ? 0 : -1,
      'data-roving-index': index,
      onKeyDown,
      onFocus: () => setActiveIndex(index),
    }),
    [current, onKeyDown],
  );

  return { getCellProps, activeIndex: current };
}
