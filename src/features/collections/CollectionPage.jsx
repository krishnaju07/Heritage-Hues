import { useEffect } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button, EmptyState, Skeleton } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import {
  SAMPLE_COLLECTION,
  SAMPLE_COLLECTION_ID,
  SAMPLE_COLLECTION_SLUG,
  STUDIO_EXTRAS,
} from '@/assets/lookbook';
import { useCollectionStore } from '@/stores';
import { SitePage } from '@/features/projects';
import { useCollectionsLoaded } from '@/features/projects/projects/useCollectionsLoaded.js';
import { cn } from '@/utils';
import { SampleCollectionView } from './collection/SampleCollectionView.jsx';
import { UserCollectionView } from './collection/UserCollectionView.jsx';

const isSample = (id) => id === SAMPLE_COLLECTION_SLUG || id === SAMPLE_COLLECTION_ID;

/** After the looks render, bring a #look-… anchor into view (links from Home and the grid). */
function useScrollToHash(ready) {
  const { hash, search } = useLocation();
  useEffect(() => {
    if (!ready || !hash) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [ready, hash, search]);
}

function UserCollectionRoute({ collectionId }) {
  const { status } = useCollectionsLoaded();
  const collection = useCollectionStore((s) => s.collections.find((c) => c.id === collectionId));
  const projects = useCollectionStore((s) => s.projects);
  useScrollToHash(status === 'ready');

  if (status !== 'ready' && status !== 'error') {
    return (
      <div className={cn(SITE_CONTAINER, 'grid gap-4 py-14')} aria-label="Loading collection">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="mt-8 h-64 w-full rounded-lg" />
      </div>
    );
  }
  if (!collection) {
    return (
      <div className={cn(SITE_CONTAINER, 'py-20')}>
        <EmptyState
          title="This collection is not on this device"
          description="Collections are saved in the browser where they were made. It may have been deleted, or the link came from another device."
          action={
            <Button icon={ArrowLeft} to="/collections">
              All collections
            </Button>
          }
        />
      </div>
    );
  }
  return <UserCollectionView collection={collection} projects={projects} />;
}

function SampleRoute() {
  useScrollToHash(true);
  return <SampleCollectionView collection={SAMPLE_COLLECTION} extras={STUDIO_EXTRAS} />;
}

/** Route "/collections/:collectionId": the sample lookbook (by slug) or a visitor's collection. */
export default function CollectionPage() {
  const { collectionId } = useParams();
  const sample = isSample(collectionId);
  const name = useCollectionStore((s) => s.collections.find((c) => c.id === collectionId)?.name);
  return (
    <SitePage title={sample ? SAMPLE_COLLECTION.name : (name ?? 'Collection')}>
      {sample ? <SampleRoute /> : <UserCollectionRoute collectionId={collectionId} />}
    </SitePage>
  );
}
