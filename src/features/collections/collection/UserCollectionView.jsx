import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreHorizontal, PenLine, Plus, Shirt, Trash2 } from 'lucide-react';
import { Button, EmptyState, IconButton, Menu, MenuItem, MenuSeparator } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { useNewProject } from '@/features/projects';
import { RenameDialog } from '@/features/projects/projects/RenameDialog.jsx';
import { useDesignActions } from '@/features/projects/projects/useDesignActions.js';
import { formatDate } from '@/features/projects/lib/time.js';
import { CAPS } from '@/constants';
import { FEATURES } from '@/config/brand.js';
import { cn } from '@/utils';
import {
  collectionLooks,
  filterBySeason,
  projectSeason,
  seasonChips,
  seasonLabel,
  sortLooks,
} from '../lib/looks.js';
import { CollectionFormDialog } from '../shared/CollectionFormDialog.jsx';
import { useCollectionActions } from '../shared/useCollectionActions.js';
import { CollectionBreadcrumb } from './CollectionBreadcrumb.jsx';
import { LookDetailsDialog } from './LookDetailsDialog.jsx';
import { LookbookRemixMenu } from './LookbookRemixMenu.jsx';
import { UserLookGrid } from './UserLookGrid.jsx';
import { UserLookSpread } from './UserLookSpread.jsx';
import { ViewControls } from './ViewControls.jsx';
import { useCollectionView } from './useCollectionView.js';
import { useLookDetails } from './useLookDetails.js';
import { useLookReorder } from './useLookReorder.js';

/**
 * One of the visitor's collections: header with details and actions, then its looks as a
 * grid (filter, sort, reorder) or as an editorial lookbook, plus every look command.
 * @param {{ collection: object, projects: Array<object> }} props
 */
export function UserCollectionView({ collection, projects }) {
  const navigate = useNavigate();
  const state = useCollectionView();
  const { openNewProject } = useNewProject();
  const designActions = useDesignActions();
  const collectionActions = useCollectionActions();
  const details = useLookDetails();
  const [renaming, setRenaming] = useState(null);
  const [editingCollection, setEditingCollection] = useState(false);

  const looks = collectionLooks(collection, projects);
  const nameOf = (id) => looks.find((l) => l.id === id)?.name ?? 'Look';
  const reorder = useLookReorder(
    collection.id,
    looks.map((l) => l.id),
    nameOf,
  );
  const chips = seasonChips(looks, projectSeason);
  const visible = sortLooks(filterBySeason(looks, state.season, projectSeason), state.sort);
  const reorderable = state.sort === 'order' && visible.length === looks.length && looks.length > 1;
  const full = looks.length >= CAPS.collectionLooks;
  const newLook = () => openNewProject({ collectionId: collection.id });
  const season = seasonLabel(collection.season);

  return (
    <div className={cn(SITE_CONTAINER, 'pb-20 pt-8 md:pt-12')}>
      <CollectionBreadcrumb name={collection.name} />
      <header className="grid gap-6 pb-10 pt-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="type-eyebrow text-accent-text">
            Your collection{season ? ` · ${season}` : ''}
          </p>
          <h1 className="type-serif mt-4 text-display text-balance text-headline">
            {collection.name}
          </h1>
          {collection.description ? (
            <p className="mt-5 max-w-prose whitespace-pre-line text-lede text-ink-muted">
              {collection.description}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setEditingCollection(true)}
              className="mt-5 rounded-xs text-body text-ink-subtle underline decoration-line-strong underline-offset-4 hover:text-ink"
            >
              Add a description and season
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
          <p className="basis-full text-label text-ink-subtle lg:text-right">
            {looks.length} {looks.length === 1 ? 'look' : 'looks'} · updated{' '}
            {formatDate(collection.updatedAt)}
          </p>
          <Button variant="primary" icon={Plus} onClick={newLook} disabled={full}>
            New look
          </Button>
          {FEATURES.garmentStudio ? (
            <LookbookRemixMenu collectionId={collection.id} disabled={full} />
          ) : null}
          <Menu
            label={`Actions for ${collection.name}`}
            align="end"
            trigger={
              <IconButton icon={MoreHorizontal} variant="secondary" label="Collection actions" />
            }
          >
            <MenuItem icon={PenLine} onSelect={() => setEditingCollection(true)}>
              Edit name, season and description…
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              icon={Trash2}
              tone="danger"
              onSelect={async () => {
                if (await collectionActions.remove(collection)) navigate('/collections');
              }}
            >
              Delete collection…
            </MenuItem>
          </Menu>
        </div>
      </header>

      {looks.length === 0 ? (
        <div className="border-t border-line pt-12">
          <EmptyState
            icon={Shirt}
            title="No looks yet"
            description={
              FEATURES.garmentStudio
                ? 'Start a design for this collection, remix a look from the lookbook, or move an existing design here from its menu on the Projects page.'
                : 'Make a keepsake, then move it here from its menu on the Projects page.'
            }
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Button variant="primary" icon={Plus} onClick={newLook}>
                  Create the first look
                </Button>
                {FEATURES.garmentStudio ? (
                  <LookbookRemixMenu collectionId={collection.id} align="start" />
                ) : null}
              </div>
            }
          />
        </div>
      ) : (
        <>
          <ViewControls state={state} chips={chips} />
          {state.view === 'grid' ? (
            <UserLookGrid
              looks={visible}
              reorderable={reorderable}
              reorder={reorder}
              actions={designActions}
              onRename={setRenaming}
              onEditDetails={details.open}
            />
          ) : (
            <div className="mt-6">
              {looks.map((meta, index) => (
                <UserLookSpread
                  key={meta.id}
                  meta={meta}
                  index={index}
                  onEditDetails={details.open}
                />
              ))}
            </div>
          )}
          {full ? (
            <p className="mt-8 text-label text-ink-subtle">
              This collection holds the maximum of {CAPS.collectionLooks} looks. Start another
              collection for more.
            </p>
          ) : null}
        </>
      )}

      <RenameDialog
        open={Boolean(renaming)}
        onClose={() => setRenaming(null)}
        title="Rename look"
        initialValue={renaming?.name ?? ''}
        maxLength={CAPS.projectNameLength}
        onSubmit={(name) => designActions.rename(renaming, name)}
      />
      <LookDetailsDialog
        open={Boolean(details.editing)}
        onClose={details.close}
        lookName={details.editing?.name}
        look={details.look}
        onSave={details.save}
      />
      <CollectionFormDialog
        open={editingCollection}
        onClose={() => setEditingCollection(false)}
        collection={collection}
        onSubmit={(values) => collectionActions.update(collection, values)}
      />
    </div>
  );
}
