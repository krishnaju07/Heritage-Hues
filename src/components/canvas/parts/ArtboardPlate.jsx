import { useLayoutEffect, useRef } from 'react';
import { ARTBOARD } from '@/constants';
import { cn } from '@/utils';

/**
 * The paper plate under the artboard: a hairline frame and soft shadow that
 * make the garment read like a lookbook page on the workspace, plus a
 * transparency checkerboard when the stage is transparent and a calm shimmer
 * while the first render is on its way. Positioned imperatively from the
 * viewport so zooming never re-renders React.
 *
 * @param {{ viewport: object, transparent: boolean, loading: boolean }} props
 */
export function ArtboardPlate({ viewport, transparent, loading }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const place = (v) => {
      el.style.transform = `translate3d(${v.pan.x}px, ${v.pan.y}px, 0)`;
      el.style.width = `${ARTBOARD.width * v.zoom}px`;
      el.style.height = `${ARTBOARD.height * v.zoom}px`;
    };
    place(viewport.get());
    return viewport.subscribe(place);
  }, [viewport]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute left-0 top-0 overflow-hidden shadow-panel ring-1 ring-line',
        transparent ? 'bg-checker' : 'bg-surface',
      )}
    >
      {loading ? <div className="absolute inset-0 animate-pulse bg-sunken motion-reduce:animate-none" /> : null}
    </div>
  );
}
