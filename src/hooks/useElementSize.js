import { useCallback, useLayoutEffect, useState } from 'react';

const ZERO = { width: 0, height: 0 };

function readSize(entry, box) {
  if (box === 'border-box' && entry.borderBoxSize?.[0]) {
    const { inlineSize, blockSize } = entry.borderBoxSize[0];
    return { width: inlineSize, height: blockSize };
  }
  return { width: entry.contentRect.width, height: entry.contentRect.height };
}

/**
 * Observe an element's size with ResizeObserver.
 * Attach the returned callback `ref` to the element.
 *
 * @param {{ box?: 'content-box' | 'border-box' }} [options]
 * @returns {{ ref: (node: Element | null) => void, width: number, height: number, element: Element | null }}
 */
export function useElementSize({ box = 'content-box' } = {}) {
  const [element, setElement] = useState(null);
  const [size, setSize] = useState(ZERO);
  const ref = useCallback((node) => setElement(node), []);

  useLayoutEffect(() => {
    if (!element) return undefined;
    const commit = (next) =>
      setSize((previous) =>
        previous.width === next.width && previous.height === next.height ? previous : next,
      );
    if (typeof ResizeObserver === 'undefined') {
      const measure = () => {
        const rect = element.getBoundingClientRect();
        commit({ width: rect.width, height: rect.height });
      };
      measure();
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) commit(readSize(entry, box));
    });
    observer.observe(element, { box });
    return () => observer.disconnect();
  }, [element, box]);

  return { ref, width: size.width, height: size.height, element };
}
