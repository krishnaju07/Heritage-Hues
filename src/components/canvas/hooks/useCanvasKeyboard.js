import { useCallback } from 'react';
import { useLatest } from '@/hooks';

const ARROWS = Object.freeze({
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
});

/**
 * Keys handled while the canvas itself has focus: arrows nudge the selected
 * motifs 1 unit (Shift: 10; locked motifs stay) and pan the view when no
 * motif is selected. Everything else (Shift+F10 included, handled by the
 * ContextMenu around the canvas) bubbles on.
 *
 * @param {{ getSelectedMotifIds: () => string[], hasMovable: () => boolean, nudge: (ids: string[], dx: number, dy: number) => void,
 *           panBy: (dx: number, dy: number) => void, enabled: boolean }} options
 * @returns {(event: KeyboardEvent) => void} onKeyDown for the canvas container
 */
export function useCanvasKeyboard(options) {
  const opts = useLatest(options);
  return useCallback(
    (event) => {
      const o = opts.current;
      if (event.target !== event.currentTarget) return;
      const dir = ARROWS[event.key];
      if (!dir || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      const step = event.shiftKey ? 10 : 1;
      const ids = o.getSelectedMotifIds();
      if (o.enabled && ids.length) {
        if (o.hasMovable()) o.nudge(ids, dir[0] * step, dir[1] * step);
      } else {
        o.panBy(-dir[0] * step * 4, -dir[1] * step * 4);
      }
    },
    [opts],
  );
}
