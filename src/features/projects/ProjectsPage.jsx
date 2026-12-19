import { useState } from 'react';
import { AlertTriangle, Plus, SearchX, Shirt } from 'lucide-react';
import { Button, EmptyState, Skeleton, Stagger } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { useCollectionStore } from '@/stores';
import { CAPS } from '@/constants';
import { clsx as cn } from 'clsx';
import { SitePage } from './SitePage.jsx';
import { useNewProject } from './newProject/NewProjectProvider.jsx';
import { ProjectTile } from './projects/ProjectTile.jsx';
import { ProjectsToolbar } from './projects/ProjectsToolbar.jsx';
import { DesignActionsMenu } from './projects/DesignActionsMenu.jsx';
import { RenameDialog } from './projects/RenameDialog.jsx';
import { useDesignActions } from './projects/useDesignActions.js';
import { useProjectFilters } from './projects/useProjectFilters.js';
import { useCollectionsLoaded } from './projects/useCollectionsLoaded.js';

const GRID = 'grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';

function LoadingGrid() {
  return (
    <ul className={GRID} aria-label="Loading designs">
      {Array.from({ length: 5 }, (_, i) => (
        <li key={i} className="grid gap-3">
          <Skeleton className="aspect-4/5 w-full rounded-md" />
          <Skeleton className="h-4 w-3/4" />
        </li>
      ))}
    </ul>
  );
}

function ProjectsContent() {
  const { openNewProject } = useNewProject();
  const { status } = useCollectionsLoaded();
  const load = useCollectionStore((s) => s.load);
  const projects = useCollectionStore((s) => s.projects);
  const collections = useCollectionStore((s) => s.collections);
  const filters = useProjectFilters(projects);
  const actions = useDesignActions();
  const [renaming, setRenaming] = useState(null);
  const collectionName = (id) => collections.find((c) => c.id === id)?.name;

  let body;
  if (status === 'error') {
    body = (
      <EmptyState
        icon={AlertTriangle}
        title="Your designs could not be read"
        description="This browser's storage did not respond. Try again; if it keeps failing, check that site data is allowed."
        action={<Button onClick={() => load()}>Try again</Button>}
      />
    );
  } else if (status !== 'ready') {
    body = <LoadingGrid />;
  } else if (projects.length === 0) {
    body = (
      <EmptyState
        icon={Shirt}
        title="No designs yet"
        description="Everything you make in the Atelier is saved here, on this device."
        action={
          <Button variant="primary" icon={Plus} onClick={() => openNewProject()}>
            Start a design
          </Button>
        }
      />
    );
  } else if (filters.visible.length === 0) {
    body = (
      <EmptyState
        icon={SearchX}
        title="No designs match"
        description={
          filters.query
            ? `Nothing is called “${filters.query}” with these filters.`
            : 'No design uses this garment.'
        }
        action={<Button onClick={filters.clear}>Clear filters</Button>}
      />
    );
  } else {
    body = (
      <Stagger as="ul" itemAs="li" itemClassName="min-w-0" inView stagger={0.04} className={GRID}>
        {filters.visible.map((meta) => (
          <ProjectTile
            key={meta.id}
            project={meta}
            caption={collectionName(meta.collectionId)}
            actions={
              <DesignActionsMenu meta={meta} actions={actions} onRename={() => setRenaming(meta)} />
            }
          />
        ))}
      </Stagger>
    );
  }

  const count = projects.length;
  return (
    <div className={cn(SITE_CONTAINER, 'pb-20 pt-10 md:pt-14')}>
      <header className="flex flex-wrap items-end justify-between gap-6 pb-8">
        <div>
          <p className="type-eyebrow text-ink-subtle">Saved on this device</p>
          <h1 className="type-serif mt-3 text-title text-headline">Projects</h1>
          <p className="mt-2 text-body text-ink-muted" aria-live="polite">
            {status === 'ready'
              ? `${count} ${count === 1 ? 'design' : 'designs'}`
              : 'Loading your designs…'}
            {filters.filtered && status === 'ready' ? ` · ${filters.visible.length} shown` : ''}
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => openNewProject()}>
          New design
        </Button>
      </header>
      {status === 'ready' && count > 0 ? (
        <ProjectsToolbar projects={projects} filters={filters} />
      ) : null}
      <div className="mt-8">{body}</div>
      <RenameDialog
        open={Boolean(renaming)}
        onClose={() => setRenaming(null)}
        title="Rename design"
        initialValue={renaming?.name ?? ''}
        maxLength={CAPS.projectNameLength}
        onSubmit={(name) => actions.rename(renaming, name)}
      />
    </div>
  );
}

/** Route "/projects": every saved design, with search, garment filter and sort. */
export default function ProjectsPage() {
  return (
    <SitePage title="Projects">
      <ProjectsContent />
    </SitePage>
  );
}
