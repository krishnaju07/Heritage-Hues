import { useEffect, useState } from 'react';
import { useLatest } from '@/hooks';
import { reportError } from '@/utils';
import { renderFullGarment } from '../lib/fullRender.js';

/**
 * A complete engine render of `project` that refreshes when `deps` change,
 * after `delay` ms of quiet (so slider drags do not queue full renders).
 * Keeps the previous canvas on screen while the next one renders.
 *
 * @param {{ enabled: boolean, project: object|null, garment: object|null, view: 'front'|'back',
 *           scale: number, resolvers: object, deps: unknown[], delay?: number }} input
 * @returns {{ canvas: HTMLCanvasElement|null, scale: number, rendering: boolean }}
 */
export function useFullRender({ enabled, project, garment, view, scale, resolvers, deps, delay = 0 }) {
  const [state, setState] = useState({ canvas: null, scale, rendering: false });
  const projectRef = useLatest(project);

  useEffect(() => {
    if (!enabled || !garment || !projectRef.current) return undefined;
    let alive = true;
    const timer = setTimeout(() => {
      setState((s) => ({ ...s, rendering: true }));
      renderFullGarment({ project: projectRef.current, garment, view, scale, resolvers }).then(
        (canvas) => alive && setState({ canvas, scale, rendering: false }),
        (error) => {
          reportError(error, 'canvas full render');
          if (alive) setState((s) => ({ ...s, rendering: false }));
        },
      );
    }, delay);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // `deps` lists what the render depends on; spreading keeps the effect honest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, garment, view, scale, resolvers, delay, ...deps]);

  useEffect(() => {
    if (!enabled) setState({ canvas: null, scale, rendering: false });
  }, [enabled, scale]);

  return state;
}
