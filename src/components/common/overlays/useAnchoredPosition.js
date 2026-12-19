import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { computePlacement, transformOriginFor } from './placement.js';

/** An empty clip: nothing painted and nothing hit-testable, but still focusable. */
const UNMEASURED_CLIP = 'inset(50%)';

/**
 * Keep a fixed-position floating element anchored to an element or a virtual
 * point ({ getBoundingClientRect }) while open: follows scroll, resize and
 * size changes of either side, at most once per frame.
 *
 * @param {object} options
 * @param {boolean} options.open
 * @param {{ current: Element | { getBoundingClientRect(): DOMRect } | null }} options.anchorRef
 * @param {{ current: HTMLElement | null }} options.floatingRef
 * @param {import('./placement.js').Side} [options.side]
 * @param {import('./placement.js').Align} [options.align]
 * @param {number} [options.offset]
 * @param {number} [options.alignOffset]
 * @param {number} [options.padding]
 * @param {boolean} [options.matchAnchorWidth] floating min-width = anchor width (listboxes)
 * @param {unknown} [options.positionKey] change to force a re-measure (new context-menu point)
 * @returns {{ style: object, placement: { side: string, align: string } | null, isPositioned: boolean, update: () => void }}
 */
export function useAnchoredPosition({
  open,
  anchorRef,
  floatingRef,
  side = 'bottom',
  align = 'center',
  offset = 6,
  alignOffset = 0,
  padding = 8,
  matchAnchorWidth = false,
  positionKey,
}) {
  const [position, setPosition] = useState(null);
  const frameRef = useRef(0);

  const update = useCallback(() => {
    const anchor = anchorRef.current;
    const floating = floatingRef.current;
    if (!anchor || !floating || typeof anchor.getBoundingClientRect !== 'function') return;
    const rect = anchor.getBoundingClientRect();
    const result = computePlacement({
      anchor: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
      // offset sizes ignore the entrance scale transform.
      floating: { width: floating.offsetWidth, height: floating.offsetHeight },
      viewport: { width: document.documentElement.clientWidth || window.innerWidth, height: window.innerHeight },
      side,
      align,
      offset,
      alignOffset,
      padding,
    });
    const next = { ...result, anchorWidth: Math.round(rect.width) };
    setPosition((previous) =>
      previous &&
      previous.x === next.x &&
      previous.y === next.y &&
      previous.side === next.side &&
      previous.availableHeight === next.availableHeight &&
      previous.anchorWidth === next.anchorWidth
        ? previous
        : next,
    );
  }, [anchorRef, floatingRef, side, align, offset, alignOffset, padding]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    update();
    const schedule = () => {
      if (frameRef.current) return;
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = 0;
        update();
      });
    };
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, { capture: true, passive: true });
    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(schedule);
      if (floatingRef.current) observer.observe(floatingRef.current);
      if (anchorRef.current instanceof Element) observer.observe(anchorRef.current);
    }
    return () => {
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, { capture: true });
      observer?.disconnect();
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    };
  }, [open, update, anchorRef, floatingRef, positionKey]);

  const style = {
    position: 'fixed',
    left: position?.x ?? 0,
    top: position?.y ?? 0,
    // Clipped away (and so not hit-testable) until measured, so the first frame
    // never flashes at the corner. Not `visibility: hidden`: the reduced-motion
    // stylesheet gives every element a short transition, so a visibility change
    // lands a frame late and the panel could not take focus when it opens.
    clipPath: position ? undefined : UNMEASURED_CLIP,
    transformOrigin: position ? transformOriginFor(position.side, position.align) : undefined,
    minWidth: matchAnchorWidth && position ? position.anchorWidth : undefined,
    '--available-height': position ? `${position.availableHeight}px` : undefined,
    '--available-width': position ? `${position.availableWidth}px` : undefined,
  };

  return {
    style,
    placement: position ? { side: position.side, align: position.align } : null,
    isPositioned: Boolean(position),
    update,
  };
}
