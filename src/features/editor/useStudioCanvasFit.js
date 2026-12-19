import { useMemo } from 'react';
import { useElementSize } from '@/hooks';
import { studioFitInsets } from './canvasInsets.js';
import { useSheetCover } from './useSheetCover.js';

/**
 * Measures what floats over the studio canvas and turns it into fit insets:
 * tablet overlay panels (left library, right inspector), a phone sheet and
 * the preview bar. Attach `canvasRef` to the canvas container and the panel
 * refs to the overlays; `toolbarArea` is the visible span the floating
 * toolbar should centre in (CSS px from each side).
 *
 * @param {object} options
 * @param {boolean} [options.preview]           preview mode (the preview bar floats at the top)
 * @param {boolean} [options.libraryOverlay]    the tablet library overlay covers the canvas
 * @param {boolean} [options.inspectorOverlay]  the tablet inspector overlay covers the canvas
 * @param {{ open: boolean, content: HTMLElement|null }} [options.sheet]  a phone bottom sheet
 */
export function useStudioCanvasFit({
  preview = false,
  libraryOverlay = false,
  inspectorOverlay = false,
  sheet,
}) {
  const canvas = useElementSize();
  const library = useElementSize({ box: 'border-box' });
  const inspector = useElementSize({ box: 'border-box' });
  const left = libraryOverlay ? Math.round(library.width) : 0;
  const right = inspectorOverlay ? Math.round(inspector.width) : 0;
  const bottom = useSheetCover(Boolean(sheet?.open), sheet?.content ?? null, canvas.element);
  const insets = useMemo(
    () =>
      studioFitInsets(
        { width: canvas.width, height: canvas.height },
        { left, right, bottom, preview },
      ),
    [canvas.width, canvas.height, left, right, bottom, preview],
  );
  return {
    canvasRef: canvas.ref,
    libraryRef: library.ref,
    inspectorRef: inspector.ref,
    insets,
    toolbarArea: { left, right },
  };
}
