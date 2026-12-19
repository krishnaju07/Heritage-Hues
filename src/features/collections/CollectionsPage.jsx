import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, BookOpen, FolderPlus } from 'lucide-react';
import { Button, EmptyState, Skeleton } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';
import { useCollectionStore } from '@/stores';
import { SitePage } from '@/features/projects';
import { useCollectionsLoaded } from '@/features/projects/projects/useCollectionsLoaded.js';
import { clsx as cn } from 'clsx';
import { SampleCollectionFeature } from './overview/SampleCollectionFeature.jsx';
import { UserCollectionRow } from './overview/UserCollectionRow.jsx';
import { CollectionFormDialog } from './shared/CollectionFormDialog.jsx';
import { useCollectionActions } from './shared/useCollectionActions.js';

const byUpdated = (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt);

function CollectionsContent() {
  const navigate = useNavigate();
  const { status } = useCollectionsLoaded();
  const load = useCollectionStore((s) => s.load);
  const collections = useCollectionStore((s) => s.collections);
  const projects = useCollectionStore((s) => s.projects);
  const actions = useCollectionActions();
  const [dialog, setDialog] = useState(null); // { collection: object|null }
  const sorted = [...collections].sort(byUpdated);

  const submit = async (values) => {
    if (dialog?.collection) return actions.update(dialog.collection, values);
    const created = await actions.create(values);
    if (created?.id) navigate(`/collections/${created.id}`);
    return Boolean(created);
  };

  let yours;
  if (status === 'error') {
    yours = (
      <EmptyState
        icon={AlertTriangle}
        title="Your collections could not be read"
        description="This browser's storage did not respond."
        action={<Button onClick={() => load()}>Try again</Button>}
      />
    );
  } else if (status !== 'ready') {
    yours = <Skeleton className="h-72 w-full rounded-lg" aria-label="Loading your collections" />;
  } else if (!sorted.length) {
    yours = (
      <EmptyState
        icon={BookOpen}
        title="No collections yet"
        description="A collection groups your looks like a lookbook: give it a season and a story, order the looks, and present them in the editorial view."
        action={
          <Button
            variant="primary"
            icon={FolderPlus}
            onClick={() => setDialog({ collection: null })}
          >
            Create a collection
          </Button>
        }
      />
    );
  } else {
    yours = sorted.map((collection, index) => (
      <UserCollectionRow
        key={collection.id}
        collection={collection}
        projects={projects}
        mirrored={index % 2 === 1}
        onEdit={() => setDialog({ collection })}
        onDelete={() => actions.remove(collection)}
      />
    ));
  }

  return (
    <div className={cn(SITE_CONTAINER, 'pb-20 pt-10 md:pt-14')}>
      <header className="flex flex-wrap items-end justify-between gap-6 pb-10">
        <div className="max-w-2xl">
          <p className="type-eyebrow text-ink-subtle">Lookbooks</p>
          <h1 className="type-serif mt-3 text-title text-headline">Collections</h1>
          <p className="mt-3 text-body text-ink-muted">
            Begin with the sample collection, then build your own: looks grouped by season and
            story.
          </p>
        </div>
        <Button variant="primary" icon={FolderPlus} onClick={() => setDialog({ collection: null })}>
          New collection
        </Button>
      </header>

      <SampleCollectionFeature collection={SAMPLE_COLLECTION} />

      <section aria-labelledby="your-collections" className="mt-20 md:mt-28">
        <div className="flex items-baseline justify-between gap-4 pb-6">
          <h2 id="your-collections" className="type-serif text-heading text-headline">
            Your collections
          </h2>
          {status === 'ready' && sorted.length ? (
            <p className="text-label text-ink-subtle">{sorted.length} on this device</p>
          ) : null}
        </div>
        {yours}
      </section>

      <CollectionFormDialog
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        collection={dialog?.collection ?? null}
        onSubmit={submit}
      />
    </div>
  );
}

/** Route "/collections": the sample collection and the visitor's own collections. */
export default function CollectionsPage() {
  return (
    <SitePage title="Collections">
      <CollectionsContent />
    </SitePage>
  );
}
