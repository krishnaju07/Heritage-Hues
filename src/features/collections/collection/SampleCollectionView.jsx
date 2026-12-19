import { Stagger } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { BRAND, FEATURES } from '@/config/brand.js';
import { cn } from '@/utils';
import { filterBySeason, sampleSeason, seasonChips } from '../lib/looks.js';
import { PrintArchiveSection } from './PrintArchiveSection.jsx';
import { StudioExtrasSection } from './StudioExtrasSection.jsx';
import { SampleLookSpread } from './SampleLookSpread.jsx';
import { SampleLookTile } from './SampleLookTile.jsx';
import { ViewControls } from './ViewControls.jsx';
import { useCollectionView } from './useCollectionView.js';
import { CollectionBreadcrumb } from './CollectionBreadcrumb.jsx';

const SAMPLE_SORTS = [
  { id: 'order', label: 'Collection order' },
  { id: 'name', label: 'Name (A–Z)' },
];

const collator = new Intl.Collator(undefined, { sensitivity: 'base' });

/**
 * The built-in sample collection: read-only looks in a grid or as an editorial lookbook,
 * each with "Make it yours" (/create?look=0X), followed by The Print Archive, the studio extras and the
 * closing line.
 * @param {object} props
 * @param {object} props.collection          SAMPLE_COLLECTION
 * @param {Array<object>} [props.extras]     STUDIO_EXTRAS, shown after the Print Archive
 */
export function SampleCollectionView({ collection, extras = [] }) {
  const state = useCollectionView();
  const chips = seasonChips(collection.looks, sampleSeason);
  const filtered = filterBySeason(collection.looks, state.season, sampleSeason);
  const looks =
    state.sort === 'name'
      ? [...filtered].sort((a, b) => collator.compare(a.title, b.title))
      : filtered;

  return (
    <div className={cn(SITE_CONTAINER, 'pb-16 pt-8 md:pt-12')}>
      <CollectionBreadcrumb name={collection.name} />
      <header className="grid gap-8 pb-10 pt-6 md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <p className="type-eyebrow text-accent-text">{collection.series} · Sample collection</p>
          <h1 className="type-serif mt-4 text-display text-headline">{collection.name}</h1>
          <p className="type-serif mt-4 text-heading italic text-ink-muted">
            {collection.subtitle}
          </p>
        </div>
        <div className="grid gap-4 md:col-span-5">
          <p className="text-body text-ink-muted">{collection.intro}</p>
          <p className="text-label text-ink-subtle">
            Designed by {collection.designer} · {collection.looks.length} looks ·{' '}
            {collection.archive.length} archive prints ·{' '}
            {FEATURES.garmentStudio
              ? `Read-only: remix any look to make it yours in the ${BRAND.studio}.`
              : 'Make any look yours as a keepsake of its prints and colours.'}
          </p>
        </div>
      </header>

      <ViewControls state={state} chips={chips} sorts={SAMPLE_SORTS} />

      {state.view === 'grid' ? (
        <Stagger
          as="ul"
          itemAs="li"
          itemClassName="min-w-0"
          key={`${state.season}-${state.sort}`}
          stagger={0.04}
          className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-5"
          aria-label="Looks"
        >
          {looks.map((look) => (
            <SampleLookTile key={look.number} look={look} collectionSlug={collection.slug} />
          ))}
        </Stagger>
      ) : (
        <div className="mt-6">
          {collection.looks.map((look, index) => (
            <SampleLookSpread key={look.number} look={look} index={index} />
          ))}
        </div>
      )}

      <PrintArchiveSection archive={collection.archive} />
      <StudioExtrasSection extras={extras} studio={BRAND.studio} />

      <footer className="border-t border-line py-16 text-center md:py-24">
        <p className="type-serif mx-auto max-w-2xl text-title text-headline">
          {collection.closingParts.title}
        </p>
        <p className="type-serif mx-auto mt-4 max-w-xl text-lede italic text-ink-muted">
          {collection.closingParts.line}
        </p>
        <p className="type-serif mt-6 text-heading text-accent-text">
          {collection.closingParts.signoff}
        </p>
      </footer>
    </div>
  );
}
