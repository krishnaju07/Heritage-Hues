import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { Button } from '@/components/common';

/**
 * The sample collection as a magazine-style feature: one tall plate and two supporting
 * photographs beside the title, subtitle, designer and the way in.
 * @param {{ collection: object }} props   SAMPLE_COLLECTION
 */
export function SampleCollectionFeature({ collection }) {
  const [first, , third, , fifth] = collection.looks;
  const href = `/collections/${collection.slug}`;
  return (
    <section aria-labelledby="sample-collection" className="grid gap-8 md:grid-cols-12 md:gap-10">
      <div className="grid grid-cols-5 gap-3 md:col-span-7 md:gap-4">
        <Link
          to={href}
          className="group col-span-3 block overflow-hidden rounded-xl bg-sunken"
          aria-label={`Open ${collection.name}`}
        >
          <img
            src={first.images.hero.src}
            width={first.images.hero.width}
            height={first.images.hero.height}
            alt={first.images.hero.alt}
            className="aspect-2/3 w-full object-cover object-top transition-transform duration-300 ease-out-quint group-hover:scale-102"
          />
        </Link>
        <div className="col-span-2 grid content-end gap-3 md:gap-4">
          <img
            src={fifth.images.portrait.src}
            width={fifth.images.portrait.width}
            height={fifth.images.portrait.height}
            alt={fifth.images.portrait.alt}
            loading="lazy"
            className="aspect-4/5 w-full rounded-md bg-sunken object-cover"
          />
          <img
            src={third.images.detail.src}
            width={third.images.detail.width}
            height={third.images.detail.height}
            alt={third.images.detail.alt}
            loading="lazy"
            className="aspect-square w-full rounded-md bg-sunken object-cover"
          />
        </div>
      </div>
      <div className="flex flex-col justify-center md:col-span-5">
        <p className="type-eyebrow text-accent-text">{collection.series} · Sample collection</p>
        <h2 id="sample-collection" className="type-serif mt-4 text-title text-headline">
          <Link to={href} className="rounded-xs decoration-1 underline-offset-6 hover:underline">
            {collection.name}
          </Link>
        </h2>
        <p className="type-serif mt-3 text-lede italic text-ink-muted">{collection.subtitle}</p>
        <p className="mt-5 max-w-prose text-body text-ink-muted">{collection.intro}</p>
        <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-line py-4">
          {[
            ['Designer', collection.designer],
            ['Looks', collection.looks.length],
            ['Archive prints', collection.archive.length],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-label text-ink-subtle">{label}</dt>
              <dd className="type-serif text-heading">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="primary" to={href} iconRight={ArrowRight}>
            Open collection
          </Button>
          <Button to={`${href}?view=editorial`} icon={BookOpen}>
            Read the lookbook
          </Button>
        </div>
      </div>
    </section>
  );
}
