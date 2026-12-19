import { useEffect, useRef, useState } from 'react';
import { getErrorMessage, reportError } from '@/utils';
import { isAbortError } from '../lib/abort.js';
import { toPreviewImage } from '../lib/previewImage.js';

/**
 * @typedef {object} PreviewState
 * @property {'idle'|'loading'|'ready'|'error'} status
 * @property {string|null} url     object URL of the last finished render (kept while a newer one renders)
 * @property {number} width        pixel size of that render
 * @property {number} height
 * @property {string|null} error   message for people
 */

/**
 * Debounced, cancellable preview rendering. Whenever `key` changes, waits `delay` ms, then
 * calls `render({ signal })`; older renders are aborted and their results ignored. The last
 * finished image stays on screen while a new one renders, so previews never flash.
 * @param {(input: { signal: AbortSignal }) => Promise<Blob | HTMLCanvasElement | OffscreenCanvas | { blob?: Blob, canvas?: any }>} render
 * @param {string} key          stable string of everything the render depends on
 * @param {{ delay?: number, enabled?: boolean }} [options]
 * @returns {PreviewState}
 */
export function usePreviewRender(render, key, { delay = 220, enabled = true } = {}) {
  const [state, setState] = useState({ status: 'idle', url: null, width: 0, height: 0, error: null });
  const renderRef = useRef(render);
  const urlRef = useRef(null);

  useEffect(() => {
    renderRef.current = render;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    setState((prev) => (prev.status === 'loading' ? prev : { ...prev, status: 'loading', error: null }));
    const timer = setTimeout(async () => {
      try {
        const output = await renderRef.current({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const image = await toPreviewImage(output);
        if (controller.signal.aborted) return;
        const url = URL.createObjectURL(image.blob);
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = url;
        setState({ status: 'ready', url, width: image.width, height: image.height, error: null });
      } catch (error) {
        if (controller.signal.aborted || isAbortError(error)) return;
        reportError(error, 'export preview');
        setState((prev) => ({ ...prev, status: 'error', error: getErrorMessage(error, 'The preview could not be drawn.') }));
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, enabled, delay]);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    },
    [],
  );

  return state;
}
