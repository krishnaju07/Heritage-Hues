import { useEffect, useMemo, useRef } from 'react';
import { useProjectStore } from '@/stores';

/**
 * Slider gesture handlers: a drag between onChangeStart and onChangeEnd
 * becomes one history entry, so one drag undoes in one step. A gesture still
 * open when the inspector unmounts (selection changed mid-drag) is closed.
 * @returns {{ onChangeStart: () => void, onChangeEnd: () => void }}
 */
export function useGesture() {
  const open = useRef(0);

  useEffect(
    () => () => {
      while (open.current > 0) {
        open.current -= 1;
        useProjectStore.getState().endGesture();
      }
    },
    [],
  );

  return useMemo(
    () => ({
      onChangeStart: () => {
        open.current += 1;
        useProjectStore.getState().beginGesture();
      },
      onChangeEnd: () => {
        if (open.current === 0) return;
        open.current -= 1;
        useProjectStore.getState().endGesture();
      },
    }),
    [],
  );
}
