import { useEffect, useRef, useState } from 'react';
import { reportError } from '@/utils';
import { isAbortError } from '../lib/abort.js';
import { toPreviewImage } from '../lib/previewImage.js';

/**
 * Renders a small set of thumbnails one after another (so the main preview keeps priority),
 * whenever `key` changes. Each finished thumbnail appears as soon as it is ready; older
 * object URLs are revoked. A thumbnail that fails stays null (its tile shows a skeleton)
 * and is logged, never shown as an error.
 * @param {string[]} ids
 * @param {(id: string, io: { signal: AbortSignal }) => Promise<unknown>} renderOne  returns a canvas, PNG blob or export result
 * @param {string} key
 * @param {{ delay?: number, enabled?: boolean }} [options]
 * @returns {Record<string, string | null>} object URL per id
 */
export function useRenderedThumbnails(ids, renderOne, key, { delay = 450, enabled = true } = {}) {
  const [urls, setUrls] = useState({});
  const renderRef = useRef(renderOne);
  const idsRef = useRef(ids);
  const ownedRef = useRef(new Set());

  useEffect(() => {
    renderRef.current = renderOne;
    idsRef.current = ids;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      for (const id of idsRef.current) {
        if (controller.signal.aborted) return;
        try {
          const output = await renderRef.current(id, { signal: controller.signal });
          if (controller.signal.aborted || !output) continue;
          const image = await toPreviewImage(output);
          if (controller.signal.aborted) return;
          const url = URL.createObjectURL(image.blob);
          ownedRef.current.add(url);
          setUrls((prev) => {
            if (prev[id]) {
              URL.revokeObjectURL(prev[id]);
              ownedRef.current.delete(prev[id]);
            }
            return { ...prev, [id]: url };
          });
        } catch (error) {
          if (controller.signal.aborted || isAbortError(error)) return;
          reportError(error, `export thumbnail ${id}`);
        }
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, enabled, delay]);

  useEffect(() => {
    const owned = ownedRef.current;
    return () => {
      owned.forEach((url) => URL.revokeObjectURL(url));
      owned.clear();
    };
  }, []);

  return urls;
}
