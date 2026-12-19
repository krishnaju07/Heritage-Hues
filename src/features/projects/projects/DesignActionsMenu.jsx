import { useNavigate } from 'react-router-dom';
import {
  Copy,
  FolderInput,
  FolderMinus,
  MoreHorizontal,
  PenLine,
  SquareArrowOutUpRight,
  Trash2,
} from 'lucide-react';
import { IconButton, Menu, MenuItem, MenuLabel, MenuSeparator, MenuSub } from '@/components/common';
import { useCollectionStore } from '@/stores';
import { buildProjectUrl } from '../lib/studioLinks.js';

/**
 * "More" menu for one saved design: open, rename, duplicate, move to a collection, delete.
 * Extra items (collection-only commands) go in `children`, above Delete.
 *
 * @param {object} props
 * @param {object} props.meta                ProjectMeta
 * @param {() => void} props.onRename        opens the rename dialog
 * @param {ReturnType<import('./useDesignActions.js').useDesignActions>} props.actions
 * @param {import('react').ReactNode} [props.children]
 */
export function DesignActionsMenu({ meta, onRename, actions, children }) {
  const navigate = useNavigate();
  const collections = useCollectionStore((s) => s.collections);
  const others = collections.filter((c) => c.id !== meta.collectionId);

  return (
    <Menu
      label={`Actions for ${meta.name}`}
      align="end"
      trigger={
        <IconButton icon={MoreHorizontal} label={`More actions for ${meta.name}`} size="sm" />
      }
    >
      <MenuItem icon={SquareArrowOutUpRight} onSelect={() => navigate(buildProjectUrl(meta.id))}>
        Open in the Atelier
      </MenuItem>
      <MenuItem icon={PenLine} onSelect={onRename}>
        Rename…
      </MenuItem>
      <MenuItem icon={Copy} onSelect={() => actions.duplicate(meta)}>
        Duplicate
      </MenuItem>
      {others.length || meta.collectionId ? (
        <MenuSub label="Move to collection" icon={FolderInput}>
          {others.length ? <MenuLabel>Collections</MenuLabel> : null}
          {others.map((collection) => (
            <MenuItem key={collection.id} onSelect={() => actions.move(meta, collection)}>
              {collection.name}
            </MenuItem>
          ))}
          {meta.collectionId ? (
            <>
              {others.length ? <MenuSeparator /> : null}
              <MenuItem icon={FolderMinus} onSelect={() => actions.move(meta, null)}>
                Remove from collection
              </MenuItem>
            </>
          ) : null}
        </MenuSub>
      ) : null}
      {children}
      <MenuSeparator />
      <MenuItem icon={Trash2} tone="danger" onSelect={() => actions.remove(meta)}>
        Delete…
      </MenuItem>
    </Menu>
  );
}
