import { useCallback, useRef, useState } from 'react';
import { useLatest } from '@/hooks';
import { SOURCE_MIME, hasDroppableData, parseSourcePayload } from '../lib/dropPlacement.js';

/**
 * HTML5 drop target for the canvas: library tiles (SOURCE_MIME payload) and
 * image files. `onDropSource(source, clientPoint)` places a motif;
 * `onDropFiles(files, clientPoint)` uploads then places. `active` is true
 * while something droppable is over the canvas (state changes only on
 * enter / leave, not on every dragover).
 *
 * @param {{ enabled: boolean, onDropSource: Function, onDropFiles: Function, onInvalid?: () => void }} options
 * @returns {{ active: boolean, handlers: object }}
 */
export function useCanvasDrop(options) {
  const opts = useLatest(options);
  const [active, setActive] = useState(false);
  const depthRef = useRef(0);

  const onDragEnter = useCallback(
    (event) => {
      if (!opts.current.enabled || !hasDroppableData(event.dataTransfer?.types)) return;
      event.preventDefault();
      depthRef.current += 1;
      setActive(true);
    },
    [opts],
  );

  const onDragOver = useCallback(
    (event) => {
      if (!opts.current.enabled || !hasDroppableData(event.dataTransfer?.types)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    },
    [opts],
  );

  const onDragLeave = useCallback(() => {
    depthRef.current = Math.max(0, depthRef.current - 1);
    if (depthRef.current === 0) setActive(false);
  }, []);

  const onDrop = useCallback(
    (event) => {
      depthRef.current = 0;
      setActive(false);
      if (!opts.current.enabled) return;
      const transfer = event.dataTransfer;
      if (!transfer || !hasDroppableData(transfer.types)) return;
      event.preventDefault();
      const point = { x: event.clientX, y: event.clientY };
      const files = Array.from(transfer.files ?? []);
      if (files.length) {
        opts.current.onDropFiles(files, point);
        return;
      }
      const source = parseSourcePayload(transfer.getData(SOURCE_MIME));
      if (source) opts.current.onDropSource(source, point);
      else opts.current.onInvalid?.();
    },
    [opts],
  );

  return { active, handlers: { onDragEnter, onDragOver, onDragLeave, onDrop } };
}
