import { useMemo } from 'react';
import { useCanvasApi } from '@/components/canvas';
import { useToast } from '@/components/common';
import { copyBorderStyle, copyMotifs, copyRegionStyle, getViewMotifs } from '@/model';
import { projectActions, useEditorStore, useProjectStore } from '@/stores';
import { reportError } from '@/utils';

const viewOf = (editor) => (editor.view === 'back' ? 'back' : 'front');

/** Selected motif ids in the current view (empty unless motifs are selected). */
function selectedMotifIds() {
  const { selection } = useEditorStore.getState();
  return selection?.type === 'motifs' && Array.isArray(selection.ids) ? selection.ids : [];
}

/**
 * Every studio command, keyed by the ids of SHORTCUTS (shortcuts.js). Commands
 * read the latest store state when they run, so the bindings never go stale;
 * each returns true when it did something (useful for tests and menus).
 *
 * @param {object} ui
 * @param {(tab?: 'keepsakes'|'files') => void} ui.openExport
 * @param {() => void} ui.toggleShortcuts
 * @param {() => Promise<void>} ui.saveNow
 * @param {boolean} [ui.frameMode]  keepsake frames show their front only: no flip
 * @returns {Record<string, () => boolean>}
 */
export function useEditorCommands({ openExport, toggleShortcuts, saveNow, frameMode = false }) {
  const canvas = useCanvasApi();
  const toast = useToast();

  return useMemo(() => {
    const editor = () => useEditorStore.getState();
    const project = () => useProjectStore.getState().project;
    const withMotifs = (run) => () => {
      const ids = selectedMotifIds();
      if (ids.length === 0 || !project()) return false;
      run(viewOf(editor()), ids);
      return true;
    };
    const setMode = (mode) => editor().setMode(mode);

    return {
      undo: () =>
        useProjectStore.getState().canUndo() ? (useProjectStore.getState().undo(), true) : false,
      redo: () =>
        useProjectStore.getState().canRedo() ? (useProjectStore.getState().redo(), true) : false,

      duplicate: withMotifs((view, ids) => {
        const copies = projectActions.duplicateMotifs(view, ids);
        if (copies.length) editor().selectMotifs(copies);
        else toast.info('No room for more motifs on this side.');
      }),
      delete: withMotifs((view, ids) => {
        projectActions.removeMotifs(view, ids);
        editor().clearSelection();
      }),

      copy: () => {
        const doc = project();
        const { selection } = editor();
        if (!doc || !selection) return false;
        if (selection.type === 'motifs' && selection.ids?.length) {
          editor().setClipboard({
            kind: 'motifs',
            items: copyMotifs(doc, viewOf(editor()), selection.ids),
          });
          toast.info(
            selection.ids.length === 1 ? 'Motif copied.' : `${selection.ids.length} motifs copied.`,
          );
          return true;
        }
        if (selection.type === 'region') {
          editor().setClipboard({
            kind: 'region-style',
            style: copyRegionStyle(doc, selection.id),
          });
          toast.info('Region style copied. Select another region and paste.');
          return true;
        }
        if (selection.type === 'border') {
          editor().setClipboard({
            kind: 'border-style',
            style: copyBorderStyle(doc, selection.id),
          });
          toast.info('Border style copied. Select another border and paste.');
          return true;
        }
        return false;
      },
      paste: () => {
        const { clipboard, selection } = editor();
        const view = viewOf(editor());
        if (!clipboard || !project()) return false;
        if (clipboard.kind === 'motifs' && clipboard.items?.length) {
          const pasted = projectActions.pasteMotifs(view, clipboard.items);
          if (pasted.length) editor().selectMotifs(pasted);
          else toast.info('No room for more motifs on this side.');
          return true;
        }
        if (clipboard.kind === 'region-style' && selection?.type === 'region' && clipboard.style) {
          projectActions.pasteRegionStyle(selection.id, clipboard.style);
          return true;
        }
        if (clipboard.kind === 'border-style' && selection?.type === 'border' && clipboard.style) {
          projectActions.pasteBorderStyle(selection.id, clipboard.style);
          return true;
        }
        return false;
      },
      selectAll: () => {
        const doc = project();
        if (!doc) return false;
        const ids = getViewMotifs(doc, viewOf(editor()))
          .filter((m) => m.visible && !m.locked)
          .map((m) => m.id);
        if (ids.length) editor().selectMotifs(ids);
        else editor().clearSelection();
        return ids.length > 0;
      },
      escape: () => {
        const state = editor();
        if (state.mode !== 'edit') {
          setMode('edit');
          return true;
        }
        if (state.selection && state.selection.type !== 'none') {
          state.clearSelection();
          return true;
        }
        return false;
      },

      group: withMotifs((view, ids) => projectActions.groupMotifs(view, ids)),
      ungroup: withMotifs((view, ids) => projectActions.ungroupMotifs(view, ids)),
      bringForward: withMotifs((view, ids) => projectActions.reorderMotifs(view, ids, 'forward')),
      sendBackward: withMotifs((view, ids) => projectActions.reorderMotifs(view, ids, 'backward')),
      bringToFront: withMotifs((view, ids) => projectActions.reorderMotifs(view, ids, 'front')),
      sendToBack: withMotifs((view, ids) => projectActions.reorderMotifs(view, ids, 'back')),
      lock: withMotifs((view, ids) => {
        const motifs = getViewMotifs(project(), view).filter((m) => ids.includes(m.id));
        projectActions.setMotifsLocked(view, ids, !motifs.every((m) => m.locked));
      }),

      toolSelect: () => (editor().setTool('select'), true),
      toolHand: () => (editor().setTool('hand'), true),
      loupe: () => (editor().toggleLoupe(), true),
      grid: () => (editor().toggleGrid(), true),
      compare: () => (editor().toggleCompare(), true),
      flipView: () => (frameMode ? false : (editor().toggleView(), true)),
      zoomFit: () => (canvas.fitToScreen({ animate: true }), true),
      zoomIn: () => (canvas.zoomIn(), true),
      zoomOut: () => (canvas.zoomOut(), true),
      preview: () => {
        const { mode } = editor();
        setMode(mode === 'preview' ? 'edit' : 'preview');
        return true;
      },

      export: () => (openExport('keepsakes'), true),
      save: () => {
        saveNow().then(
          () => toast.success('Saved.'),
          (error) => {
            reportError(error, 'editor: save now');
            toast.error(error, { title: 'Couldn’t save' });
          },
        );
        return true;
      },
      shortcuts: () => (toggleShortcuts(), true),
    };
  }, [canvas, openExport, saveNow, toast, toggleShortcuts, frameMode]);
}
