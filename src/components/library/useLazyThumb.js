import { useEffect, useState } from 'react';
import { useLatest } from '@/hooks';
import { reportError } from '@/utils';
import { libraryThumbs } from './thumbCache.js';

const ROOT_MARGIN = '240px';

/**
 * Lazily rendered, cached thumbnail. Rendering starts when the tile scrolls
 * within ROOT_MARGIN of the viewport, so long lists stay cheap.
 *
 * @param {string|null} key   stable cache key; null disables rendering
 * @param {() => Promise<string|null> | string | null} render  produces a data URL
 * @returns {{ ref: (node: Element|null) => void, src: string|null, failed: boolean }}
 */
export function useLazyThumb(key, render) {
  const [node, setNode] = useState(null);
  const [inView, setInView] = useState(false);
  const [result, setResult] = useState({ key: null, src: null, failed: false });
  const renderRef = useLatest(render);

  useEffect(() => {
    if (!node || inView) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: ROOT_MARGIN },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, inView]);

  const cached = key ? libraryThumbs.peek(key) : null;

  useEffect(() => {
    if (!inView || !key || libraryThumbs.peek(key)) return undefined;
    let cancelled = false;
    libraryThumbs
      .get(key, () => renderRef.current())
      .then(
        (src) => {
          if (!cancelled) setResult({ key, src, failed: !src });
        },
        (error) => {
          reportError(error, `library thumbnail ${key}`);
          if (!cancelled) setResult({ key, src: null, failed: true });
        },
      );
    return () => {
      cancelled = true;
    };
  }, [inView, key, renderRef]);

  const own = result.key === key ? result : null;
  return { ref: setNode, src: cached ?? own?.src ?? null, failed: Boolean(own?.failed) };
}
