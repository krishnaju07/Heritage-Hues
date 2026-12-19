import { useMemo } from 'react';

/**
 * Combine refs (callback or object) into one callback ref.
 * @param {...(((node: any) => void) | { current: any } | null | undefined)} refs
 */
export function mergeRefs(...refs) {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref && typeof ref === 'object') ref.current = node;
    }
  };
}

/** Memoised mergeRefs. */
export function useMergedRefs(...refs) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the refs themselves are the dependencies
  return useMemo(() => mergeRefs(...refs), refs);
}

/** The ref passed to an element (React 19 keeps it in props). */
export function getElementRef(element) {
  return element?.props?.ref ?? null;
}

/**
 * Chain two event handlers: theirs (from the consumer's element) first; ours
 * runs unless theirs called preventDefault.
 */
export function composeHandlers(theirs, ours) {
  return (event, ...rest) => {
    theirs?.(event, ...rest);
    if (!event?.defaultPrevented) ours?.(event, ...rest);
  };
}

/** Space-separated id list without empties ('aria-describedby'). */
export function joinIds(...ids) {
  const value = ids.filter(Boolean).join(' ');
  return value || undefined;
}
