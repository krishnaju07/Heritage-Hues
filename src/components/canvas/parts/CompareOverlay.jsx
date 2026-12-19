import { useLayoutEffect, useRef } from 'react';
import { ChevronsLeftRight } from 'lucide-react';
import { Spinner } from '@/components/common';
import { ARTBOARD } from '@/constants';
import { clamp } from '@/utils';

/**
 * Compare mode's divider: a hairline across the artboard with a handle you
 * drag (or move with the arrow keys: 2 %, Shift 10 %, Home / End) and the
 * "Original" / "Your design" labels. Position changes redraw the compare
 * layer imperatively; the store is updated when a drag ends.
 *
 * @param {{ viewport: object, positionRef: { current: number }, onPreview: (position: number) => void,
 *           onCommit: (position: number) => void, rendering: boolean }} props
 *   onPreview runs on every move (redraw only), onCommit once per change
 */
export function CompareOverlay({ viewport, positionRef, onPreview, onCommit, rendering }) {
  const rootRef = useRef(null);
  const handleRef = useRef(null);
  const dragRef = useRef(null);
  const placeRef = useRef(() => {});

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const place = (v = viewport.get()) => {
      const width = ARTBOARD.width * v.zoom;
      root.style.transform = `translate3d(${v.pan.x}px, ${v.pan.y}px, 0)`;
      root.style.width = `${width}px`;
      root.style.height = `${ARTBOARD.height * v.zoom}px`;
      root.style.setProperty('--split', `${positionRef.current * width}px`);
      handleRef.current?.setAttribute('aria-valuenow', String(Math.round(positionRef.current * 100)));
      handleRef.current?.setAttribute('aria-valuetext', `${Math.round(positionRef.current * 100)} percent original`);
    };
    place();
    placeRef.current = place;
    return viewport.subscribe(place);
  }, [viewport, positionRef]);

  const setPosition = (value) => {
    positionRef.current = clamp(value, 0, 1);
    placeRef.current();
    onPreview(positionRef.current);
  };

  const fromPointer = (event) => {
    const rect = rootRef.current.getBoundingClientRect();
    return rect.width > 0 ? (event.clientX - rect.left) / rect.width : positionRef.current;
  };

  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = event.pointerId;
    handleRef.current?.focus({ preventScroll: true });
    setPosition(fromPointer(event));
  };
  const onPointerMove = (event) => {
    if (dragRef.current !== event.pointerId) return;
    event.stopPropagation();
    setPosition(fromPointer(event));
  };
  const onPointerUp = (event) => {
    if (dragRef.current !== event.pointerId) return;
    event.stopPropagation();
    dragRef.current = null;
    onCommit(positionRef.current);
  };

  const onKeyDown = (event) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    const keys = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step };
    let next = null;
    if (event.key in keys) next = positionRef.current + keys[event.key];
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = 1;
    if (next === null) return;
    event.preventDefault();
    event.stopPropagation();
    setPosition(next);
    onCommit(positionRef.current);
  };

  return (
    <div ref={rootRef} className="pointer-events-none absolute left-0 top-0 z-[5]">
      <div className="absolute inset-y-0 left-[var(--split)] w-px -translate-x-1/2 bg-raised shadow-[0_0_0_1px_var(--color-line-strong)]" />
      <div
        className="pointer-events-auto absolute inset-y-0 left-[var(--split)] w-6 -translate-x-1/2 cursor-ew-resize touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          ref={handleRef}
          role="slider"
          tabIndex={0}
          aria-label="Compare divider: original on the left, your design on the right"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-orientation="horizontal"
          onKeyDown={onKeyDown}
          className="absolute left-1/2 top-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md border border-line-strong bg-raised text-ink shadow-float transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:scale-95 pointer-coarse:size-11 motion-reduce:transition-none"
        >
          <ChevronsLeftRight aria-hidden="true" size={16} strokeWidth={1.75} />
        </div>
      </div>
      <span className="type-eyebrow absolute left-3 top-3 flex items-center gap-1.5 rounded-xs bg-raised/90 px-2 py-1 text-ink-muted shadow-hairline">
        Original {rendering ? <Spinner size="xs" /> : null}
      </span>
      <span className="type-eyebrow absolute right-3 top-3 rounded-xs bg-raised/90 px-2 py-1 text-accent-text shadow-hairline">Your design</span>
    </div>
  );
}
