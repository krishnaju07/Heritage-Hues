/*
 * Context-menu commands (ids from lib/contextMenuModel.js). Document edits
 * go through projectActions (one undo step each); copy / paste use the
 * editor's clipboard so ⌘C / ⌘V in the editor see the same data.
 */
import { projectActions, useEditorStore, useLibraryStore } from '@/stores';
import { AppError } from '@/utils';
import { centerMotifsAt } from './lib/geometry.js';
import { selectedMotifIds } from './lib/selection.js';

const editor = () => useEditorStore.getState();

function pasteMotifsAt(view, point) {
  const clip = editor().clipboard;
  if (clip?.kind !== 'motifs') return;
  const items = point ? centerMotifsAt(clip.items, point) : clip.items;
  const ids = projectActions.pasteMotifs(view, items, { offset: point ? 0 : undefined });
  if (ids.length) editor().select({ type: 'motifs', ids });
}

const REORDER = { bringForward: 'forward', sendBackward: 'backward', bringToFront: 'front', sendToBack: 'back' };

/**
 * @param {string} id command id
 * @param {{ target: { hit: object, point?: {x:number,y:number}|null }, latest: object, viewport: object, toast: object }} context
 */
export function runMenuCommand(id, { target, latest, viewport, toast }) {
  const { view, motifs } = latest;
  const ids = selectedMotifIds(latest.selection);
  const hit = target?.hit ?? { type: 'none' };

  if (REORDER[id]) return projectActions.reorderMotifs(view, ids, REORDER[id]);
  switch (id) {
    case 'copy': {
      const items = projectActions.copyMotifs(view, ids);
      if (items?.length) editor().setClipboard({ kind: 'motifs', items });
      return undefined;
    }
    case 'paste':
      return pasteMotifsAt(view, target?.point ?? null);
    case 'duplicate': {
      const copies = projectActions.duplicateMotifs(view, ids);
      if (copies.length) editor().select({ type: 'motifs', ids: copies });
      return undefined;
    }
    case 'delete':
      projectActions.removeMotifs(view, ids);
      return editor().clearSelection();
    case 'flipX':
      return projectActions.flipMotifs(view, ids, 'x');
    case 'flipY':
      return projectActions.flipMotifs(view, ids, 'y');
    case 'lock':
    case 'unlock':
      return projectActions.setMotifsLocked(view, ids, id === 'lock');
    case 'hide':
      return projectActions.setMotifsVisible(view, ids, false);
    case 'group': {
      projectActions.groupMotifs(view, ids);
      return undefined;
    }
    case 'ungroup':
      return projectActions.ungroupMotifs(view, ids);
    case 'saveToLibrary': {
      const motif = motifs.find((m) => m.id === ids[0]);
      if (!motif) return undefined;
      return useLibraryStore
        .getState()
        .saveMotif({ name: motif.name, source: motif.source, colors: motif.colors })
        .then(
          () => toast.success(`Saved “${motif.name || 'Motif'}” to your library`),
          (error) => toast.error(error),
        );
    }
    case 'selectRegion':
      return editor().selectRegion(hit.id);
    case 'copyRegionStyle': {
      const style = projectActions.copyRegionStyle(hit.id);
      if (style) editor().setClipboard({ kind: 'region-style', style });
      return undefined;
    }
    case 'pasteRegionStyle': {
      const clip = editor().clipboard;
      return clip?.kind === 'region-style' ? projectActions.pasteRegionStyle(hit.id, clip.style) : undefined;
    }
    case 'clearPrints': {
      const style = projectActions.copyRegionStyle(hit.id);
      return style ? projectActions.pasteRegionStyle(hit.id, { ...style, prints: [] }) : undefined;
    }
    case 'resetRegion':
      return projectActions.resetRegion(hit.id);
    case 'selectBorder':
      return editor().selectBorder(hit.id);
    case 'copyBorderStyle': {
      const style = projectActions.copyBorderStyle(hit.id);
      if (style) editor().setClipboard({ kind: 'border-style', style });
      return undefined;
    }
    case 'pasteBorderStyle': {
      const clip = editor().clipboard;
      return clip?.kind === 'border-style' ? projectActions.pasteBorderStyle(hit.id, clip.style) : undefined;
    }
    case 'hideBorder':
      return projectActions.setBorderVisible(hit.id, false);
    case 'resetBorder':
      return projectActions.resetBorder(hit.id);
    case 'selectAll': {
      const all = motifs.filter((m) => m.visible !== false).map((m) => m.id);
      return editor().select(all.length ? { type: 'motifs', ids: all } : { type: 'none' });
    }
    case 'fit':
      return viewport.fit();
    default:
      toast.error(new AppError('canvas/unknown-command', 'That action is not available here.'));
      return undefined;
  }
}
