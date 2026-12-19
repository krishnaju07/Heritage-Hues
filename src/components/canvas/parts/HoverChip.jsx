import { forwardRef, useImperativeHandle, useRef } from 'react';

const OFFSET = { x: 14, y: 18 };

/**
 * Small label that follows the pointer naming what is under it ("Front body",
 * "Hem border", "Lotus"). Its text changes only when the hovered target
 * changes; `move(point)` repositions it without a React render.
 *
 * @param {{ label: string|null, detail?: string|null }} props
 * @param {import('react').Ref<{ move: (point: {x:number,y:number}|null) => void }>} ref
 */
export const HoverChip = forwardRef(function HoverChip({ label, detail }, ref) {
  const elRef = useRef(null);
  const lastRef = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      move(point) {
        lastRef.current = point;
        const el = elRef.current;
        if (!el) return;
        if (!point) {
          el.style.opacity = '0';
          return;
        }
        el.style.transform = `translate3d(${Math.round(point.x + OFFSET.x)}px, ${Math.round(point.y + OFFSET.y)}px, 0)`;
        el.style.opacity = '1';
      },
    }),
    [],
  );

  if (!label) return null;
  const p = lastRef.current;
  return (
    <div
      ref={elRef}
      aria-hidden="true"
      style={{
        transform: p ? `translate3d(${Math.round(p.x + OFFSET.x)}px, ${Math.round(p.y + OFFSET.y)}px, 0)` : undefined,
        opacity: p ? 1 : 0,
      }}
      className="pointer-events-none absolute left-0 top-0 z-10 flex max-w-60 items-baseline gap-1.5 truncate rounded-xs border border-line bg-raised px-2 py-0.5 text-label font-medium text-ink shadow-hairline transition-opacity duration-150"
    >
      <span className="truncate">{label}</span>
      {detail ? <span className="type-eyebrow shrink-0 text-ink-subtle">{detail}</span> : null}
    </div>
  );
});
