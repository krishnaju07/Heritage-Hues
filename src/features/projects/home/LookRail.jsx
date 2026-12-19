import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Shuffle } from 'lucide-react';
import { Button, IconButton } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { clsx as cn } from 'clsx';
import { seasonLabel } from '@/features/collections/lib/looks.js';
import { buildRemixUrl } from '../lib/studioLinks.js';

/**
 * "Remix a look": an editorial rail of the ten lookbook looks. Each card links to the look
 * in the lookbook and opens it in the Atelier as an editable design.
 *
 * @param {object} props
 * @param {Array<object>} props.looks          SampleLook[]
 * @param {string} props.collectionSlug        sample collection slug, for "View in the lookbook"
 * @param {string} [props.id]                  section id (scroll target of the hero's "Remix a look")
 */
export function LookRail({ looks, collectionSlug, id = 'looks' }) {
  const railRef = useRef(null);

  const scrollByCard = (direction) => {
    const rail = railRef.current;
    const card = rail?.querySelector('li');
    if (!rail || !card) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollBy({
      left: direction * (card.getBoundingClientRect().width + 24),
      behavior: reduce ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 border-y border-line bg-surface py-16 md:py-24"
    >
      <div className={cn(SITE_CONTAINER, 'flex flex-wrap items-end justify-between gap-6')}>
        <div className="max-w-xl">
          <p className="type-eyebrow text-ink-subtle">Ten looks · Hues Collection 1</p>
          <h2 id={`${id}-title`} className="type-serif mt-3 text-title text-headline">
            Remix a <em>look</em>
          </h2>
          <p className="mt-4 text-body text-ink-muted">
            Start from a finished look: its prints, borders and colours open in the Atelier, ready
            for you to change.
          </p>
        </div>
        <div className="flex gap-2">
          <IconButton icon={ArrowLeft} label="Previous looks" onClick={() => scrollByCard(-1)} />
          <IconButton icon={ArrowRight} label="More looks" onClick={() => scrollByCard(1)} />
        </div>
      </div>

      <ol
        ref={railRef}
        className="scrollbar-none mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-5 px-5 pb-14 sm:scroll-px-8 sm:px-8 lg:scroll-px-12 lg:px-12 xl:px-[max(3rem,calc((100vw-80rem)/2+3rem))]"
      >
        {looks.map((look, index) => {
          const image = index % 3 === 2 ? look.images.walk : look.images.hero;
          return (
            <li
              key={look.number}
              className={cn(
                'w-64 shrink-0 snap-start sm:w-72',
                index % 2 === 1 && 'md:translate-y-12',
              )}
            >
              <article aria-labelledby={`look-${look.number}-title`} className="grid gap-4">
                <Link
                  to={`/collections/${collectionSlug}?view=editorial#look-${look.number}`}
                  className="group block overflow-hidden rounded-xs bg-sunken"
                  aria-label={`Look ${look.number}, ${look.title}: view in the lookbook`}
                >
                  <img
                    src={image.src}
                    width={image.width}
                    height={image.height}
                    alt={image.alt}
                    loading="lazy"
                    decoding="async"
                    className="aspect-3/4 w-full object-cover object-top transition-transform duration-300 ease-out-quint group-hover:scale-103"
                  />
                </Link>
                <div>
                  <h3
                    id={`look-${look.number}-title`}
                    className="type-serif text-lede uppercase tracking-wide"
                  >
                    Look {look.number} — {look.title}
                  </h3>
                  <p className="type-eyebrow mt-1 text-accent-text">{seasonLabel(look.season)}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Shuffle}
                  to={buildRemixUrl(look.number)}
                  className="justify-self-start"
                  aria-label={`Remix look ${look.number}, ${look.title}`}
                >
                  Remix
                </Button>
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
