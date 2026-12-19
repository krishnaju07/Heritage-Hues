import { useRef } from 'react';
import { useLatest, useRafCallback } from '@/hooks';

/**
 * Pointer-captured drag over an element that reports the pointer position as
 * 0…1 fractions of the element box, at most once per frame.
 *
 * @param {{ onStart?: () => void, onMove: (point: { x: number, y: number, shiftKey: boolean }) => void, onEnd?: () => void, disabled?: boolean }} handlers
 * @returns {{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture }} props for the element
 */
export function usePointerDrag(handlers) {
  const latest = useLatest(handlers);
  const activeRef = useRef(false);
  const elementRef = useRef(null);

  const move = useRafCallback((clientX, clientY, shiftKey) => {
    const element = elementRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const x = rect.width > 0 ? Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) : 0;
    const y = rect.height > 0 ? Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)) : 0;
    latest.current.onMove({ x, y, shiftKey });
  });

  const finish = () => {
    if (!activeRef.current) return;
    move.flush();
    activeRef.current = false;
    latest.current.onEnd?.();
  };

  return {
    onPointerDown(event) {
      if (latest.current.disabled || event.button !== 0) return;
      event.preventDefault();
      elementRef.current = event.currentTarget;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.currentTarget.focus?.({ preventScroll: true });
      activeRef.current = true;
      latest.current.onStart?.();
      move(event.clientX, event.clientY, event.shiftKey);
    },
    onPointerMove(event) {
      if (activeRef.current) move(event.clientX, event.clientY, event.shiftKey);
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
  };
}
