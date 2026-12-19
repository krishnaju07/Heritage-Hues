import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { getMotif } from '@/assets/motifs';
import { MenuItem, useConfirm, useToast } from '@/components/common';
import { listUsedAssetIds } from '@/model';
import { useLibraryStore, useProjectStore } from '@/stores';
import { reportError } from '@/utils';
import { RenameDialog } from './RenameDialog.jsx';
import { SourceTile } from './SourceTile.jsx';
import { assetThumbSrc, motifThumbKey, renderMotifThumb } from './thumbRenderers.js';
import { UploadDropZone } from './UploadDropZone.jsx';
import { useLazyThumb } from './useLazyThumb.js';
import { useLibraryUploads } from './useLibraryUploads.js';

/** Thumbnail of a saved motif: its library motif (recoloured) or its upload. */
function useSavedThumb(saved, assets) {
  const motif = saved.source?.kind === 'motif' ? getMotif(saved.source.motifId) : null;
  const asset =
    saved.source?.kind === 'asset' ? assets.find((a) => a.id === saved.source.assetId) : null;
  const lazy = useLazyThumb(motif ? motifThumbKey(motif, saved.colors) : null, () =>
    renderMotifThumb(motif, saved.colors),
  );
  return { ref: lazy.ref, src: motif ? lazy.src : assetThumbSrc(asset) };
}

export function SavedTile({ saved, assets, ...rest }) {
  const { ref, src } = useSavedThumb(saved, assets);
  return (
    <SourceTile
      item={saved}
      source={saved.source}
      colors={saved.colors}
      src={src}
      thumbRef={ref}
      detail="Saved"
      {...rest}
    />
  );
}

/**
 * Personal library: upload artwork (drop or pick), then place, fill or border
 * with it; rename and delete uploads; reuse motifs saved from the canvas.
 *
 * @param {object} props
 * @param {ReturnType<typeof import('./useLibraryActions.js').useLibraryActions>} props.actions
 * @param {ReturnType<typeof import('./SourceMenuItems.jsx').useSourceTargets>} props.targets
 * @param {(ref: object) => void} props.onUsed
 */
export function UploadsView({ actions, targets, onUsed }) {
  const assets = useLibraryStore((s) => s.assets) ?? [];
  const savedMotifs = useLibraryStore((s) => s.savedMotifs) ?? [];
  const renameAsset = useLibraryStore((s) => s.renameAsset);
  const removeAsset = useLibraryStore((s) => s.removeAsset);
  const removeSavedMotif = useLibraryStore((s) => s.removeSavedMotif);
  const project = useProjectStore((s) => s.project);
  const { uploadFiles, progress, rejectFiles } = useLibraryUploads();
  const confirm = useConfirm();
  const toast = useToast();
  const [renaming, setRenaming] = useState(null);

  const rename = async (id, name) => {
    try {
      await renameAsset(id, name);
      return true;
    } catch (error) {
      reportError(error, 'library rename');
      toast.error(error, { title: 'Couldn’t rename it' });
      return false;
    }
  };

  const remove = async (asset) => {
    const inUse = project ? listUsedAssetIds(project).includes(asset.id) : false;
    const ok = await confirm({
      title: `Delete ${asset.name}?`,
      description: inUse
        ? 'This design uses it. Those prints and motifs will disappear from the garment. You can undo the design change, but the upload itself is gone.'
        : 'It is removed from your uploads in this browser.',
      confirmLabel: 'Delete upload',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await removeAsset(asset.id);
      toast.success(`${asset.name} deleted.`);
    } catch (error) {
      reportError(error, 'library delete');
      toast.error(error, { title: 'Couldn’t delete it' });
    }
  };

  const forget = async (saved) => {
    const ok = await confirm({
      title: `Remove ${saved.name} from saved motifs?`,
      confirmLabel: 'Remove',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await removeSavedMotif(saved.id);
    } catch (error) {
      reportError(error, 'library forget saved motif');
      toast.error(error, { title: 'Couldn’t remove it' });
    }
  };

  return (
    <div className="space-y-5 px-3 pb-4">
      <UploadDropZone onFiles={uploadFiles} onReject={rejectFiles} progress={progress} />

      <section aria-labelledby="uploads-heading">
        <h3 id="uploads-heading" className="type-eyebrow px-1 pb-2 text-ink-subtle">
          Uploads {assets.length > 0 ? <span className="tabular">({assets.length})</span> : null}
        </h3>
        {assets.length === 0 ? (
          <p className="px-1 text-label text-ink-muted">
            Nothing uploaded yet. Your block prints, sketches and scans appear here.
          </p>
        ) : (
          <ul className="grid grid-cols-3 gap-1.5">
            {assets.map((asset) => (
              <li key={asset.id}>
                <SourceTile
                  item={asset}
                  source={{ kind: 'asset', assetId: asset.id }}
                  colors={null}
                  src={assetThumbSrc(asset)}
                  detail={asset.kind === 'vector' ? 'SVG' : 'Image'}
                  actions={actions}
                  targets={targets}
                  onUsed={() => onUsed({ type: 'asset', id: asset.id })}
                  extraMenu={
                    <>
                      <MenuItem
                        icon={Pencil}
                        onSelect={() => setRenaming({ id: asset.id, name: asset.name })}
                      >
                        Rename
                      </MenuItem>
                      <MenuItem icon={Trash2} tone="danger" onSelect={() => remove(asset)}>
                        Delete
                      </MenuItem>
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="saved-heading">
        <h3 id="saved-heading" className="type-eyebrow px-1 pb-2 text-ink-subtle">
          Saved motifs
        </h3>
        {savedMotifs.length === 0 ? (
          <p className="px-1 text-label text-ink-muted">
            Recoloured a motif you love? Select it on the garment and choose “Save to library” in
            the inspector.
          </p>
        ) : (
          <ul className="grid grid-cols-3 gap-1.5">
            {savedMotifs.map((saved) => (
              <li key={saved.id}>
                <SavedTile
                  saved={saved}
                  assets={assets}
                  actions={actions}
                  targets={targets}
                  onUsed={() => onUsed({ type: 'saved', id: saved.id })}
                  extraMenu={
                    <MenuItem icon={Trash2} tone="danger" onSelect={() => forget(saved)}>
                      Remove from saved
                    </MenuItem>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <RenameDialog item={renaming} onRename={rename} onClose={() => setRenaming(null)} />
    </div>
  );
}
