import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { Spinner } from '@/components/common';
import { ARTBOARD } from '@/constants';
import { screenToGarment } from '../lib/viewportMath.js';

/** Lens diameter in CSS px and its magnification over the canvas view. */
export const LOUPE_SIZE = 184;
export const LOUPE_MAGNIFICATION = 2.5;

/**
 * Detail loupe: a round lens that follows the pointer and shows the design
 * 2.5× larger, drawn from a sharper full engine render (not an enlarged
 * screenshot), so weave, print detail and borders can be inspected. On touch
 * it floats above the finger. `move(point, pointerType)` repositions it
 * without a React render.
 *
 * @param {{ source: HTMLCanvasElement|null, sourceScale: number, viewport: object, rendering: boolean }} props
 */
export const Loupe = forwardRef(function Loupe({ source, sourceScale, viewport, rendering }, ref) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const pointRef = useRef(null);
  const touchRef = useRef(false);

  const draw = useCallback(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const point = pointRef.current;
    if (!root || !canvas) return;
    const view = viewport.get();
    const g = point ? screenToGarment(point, view) : null;
    const inside = g && g.x >= 0 && g.y >= 0 && g.x <= ARTBOARD.width && g.y <= ARTBOARD.height;
    if (!inside) {
      root.style.opacity = '0';
      return;
    }
    const lift = touchRef.current ? LOUPE_SIZE * 0.75 : 0;
    root.style.transform = `translate3d(${point.x - LOUPE_SIZE / 2}px, ${point.y - LOUPE_SIZE / 2 - lift}px, 0)`;
    root.style.opacity = '1';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(LOUPE_SIZE * dpr);
    if (canvas.width !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, px, px);
    if (!source) return;
    // Garment units visible across the lens, then the matching source rectangle.
    const units = LOUPE_SIZE / (view.zoom * LOUPE_MAGNIFICATION);
    const sw = units * sourceScale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, g.x * sourceScale - sw / 2, g.y * sourceScale - sw / 2, sw, sw, 0, 0, px, px);
  }, [source, sourceScale, viewport]);

  useImperativeHandle(
    ref,
    () => ({
      move(point, pointerType) {
        pointRef.current = point;
        touchRef.current = pointerType === 'touch' || pointerType === 'pen';
        draw();
      },
    }),
    [draw],
  );

  useEffect(() => {
    draw();
    return viewport.subscribe(draw);
  }, [draw, viewport]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      style={{ width: LOUPE_SIZE, height: LOUPE_SIZE, opacity: 0 }}
      className="pointer-events-none absolute left-0 top-0 z-10 overflow-hidden rounded-full border-2 border-raised bg-surface shadow-pop ring-1 ring-line-strong transition-opacity duration-150"
    >
      <canvas ref={canvasRef} className="block size-full" />
      {rendering && !source ? (
        <span className="absolute inset-0 grid place-items-center text-ink-muted">
          <Spinner size="sm" />
        </span>
      ) : null}
      <span className="absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-raised bg-ink/50" />
    </div>
  );
});
