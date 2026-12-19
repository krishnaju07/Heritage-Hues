import { Link } from 'react-router-dom';
import { Shuffle } from 'lucide-react';
import { Button } from '@/components/common';
import { buildRemixUrl } from '@/features/projects';
import { seasonLabel } from '../lib/looks.js';

/**
 * Grid tile for a sample look: the photograph (opens the look's spread in the editorial view),
 * the numbered title, season and a Remix action.
 * @param {{ look: object, collectionSlug: string }} props
 */
export function SampleLookTile({ look, collectionSlug }) {
  const headingId = `tile-look-${look.number}`;
  return (
    <article aria-labelledby={headingId} className="group grid grid-cols-1 gap-3">
      <Link
        to={`/collections/${collectionSlug}?view=editorial#look-${look.number}`}
        className="block overflow-hidden rounded-xs bg-sunken"
        aria-label={`Look ${look.number}, ${look.title}: read in the editorial view`}
      >
        <img
          src={look.images.hero.src}
          width={look.images.hero.width}
          height={look.images.hero.height}
          alt={look.images.hero.alt}
          loading="lazy"
          decoding="async"
          className="aspect-3/4 w-full object-cover object-top transition-transform duration-300 ease-out-quint group-hover:scale-102"
        />
      </Link>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={headingId} className="type-serif text-lede">
            <span className="text-ink-subtle tabular">{look.number}</span> {look.title}
          </h3>
          <p className="type-eyebrow mt-1 text-accent-text">{seasonLabel(look.season)}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          icon={Shuffle}
          to={buildRemixUrl(look.number)}
          aria-label={`Remix look ${look.number}, ${look.title}`}
        >
          Remix
        </Button>
      </div>
    </article>
  );
}
