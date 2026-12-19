import { useEffect, useState } from 'react';

/**
 * How many CSS px of the canvas a bottom sheet covers, so the garment can be
 * fitted into the strip that stays visible above it. The sheet's top comes
 * from its layout position (offsetTop ignores the slide-in transform), and is
 * re-read whenever the sheet content resizes (orientation, keyboard).
 *
 * @param {boolean} open                       the sheet is showing
 * @param {HTMLElement|null} content           an element inside the sheet
 * @param {Element|null} canvas                the canvas container
 * @returns {number}
 */
export function useSheetCover(open, content, canvas) {
  const [cover, setCover] = useState(0);

  useEffect(() => {
    if (!open || !content || !canvas || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      const panel = content.closest('[role="dialog"]');
      const frame = panel?.offsetParent;
      if (!panel || !frame) return;
      const top = frame.getBoundingClientRect().top + panel.offsetTop;
      setCover(Math.max(0, Math.round(canvas.getBoundingClientRect().bottom - top)));
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, [open, content, canvas]);

  return open && content ? cover : 0;
}
