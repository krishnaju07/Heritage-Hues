import { useEffect } from 'react';
import { useEditorStore } from '@/stores';

/*
 * Keeps the editor store's zoom / pan in step with the canvas viewport, both
 * ways. The canvas writes (once per frame) through commitViewportToEditor;
 * changes made by anyone else (e.g. the store's own zoomBy / setZoom) are
 * applied to the canvas by useFollowEditorViewport. A pan of exactly (0, 0)
 * is the store's "fit" request (fitToScreen / resetForProject).
 */
const sync = { writing: false, written: null };

/**
 * Write the canvas viewport to the editor store.
 * @param {{ zoom: number, pan: { x: number, y: number } }} view
 */
export function commitViewportToEditor({ zoom, pan }) {
  const store = useEditorStore.getState();
  sync.writing = true;
  try {
    store.setZoom(zoom);
    store.setPan(pan);
  } finally {
    sync.writing = false;
  }
  const after = useEditorStore.getState();
  sync.written = { zoom: after.zoom, pan: after.pan };
}

/**
 * Apply zoom / pan changes that other code makes in the editor store.
 * @param {object} viewport useViewportController result
 */
export function useFollowEditorViewport(viewport) {
  useEffect(
    () =>
      useEditorStore.subscribe((state, prev) => {
        if (sync.writing || (state.zoom === prev.zoom && state.pan === prev.pan)) return;
        const written = sync.written;
        if (written && state.zoom === written.zoom && state.pan === written.pan) return;
        if (state.pan.x === 0 && state.pan.y === 0) viewport.fit();
        else viewport.set({ zoom: state.zoom, pan: state.pan });
      }),
    [viewport],
  );
}
