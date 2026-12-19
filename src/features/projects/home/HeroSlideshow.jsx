import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { IconButton } from '@/components/common';
import { cn } from '@/utils';
import { seasonLabel } from '@/features/collections/lib/looks.js';

/** Time each look stays up before the crossfade (docs/EXPERIENCE.md §0: about 4.5 s). */
export const HERO_SLIDE_MS = 4500;
const FADE_S = 0.9;

/**
 * Home hero plate: every lookbook look in turn, as a slow crossfade with its caption
 * ("LOOK 04 — CRIMSON LATTICE MAXI" and the season) and numbered controls. It pauses while the
 * pointer is over it or focus is inside it, and the pause button stops it for good. Under
 * reduced motion it never advances by itself and the change is an instant cut. The next look's
 * photograph is fetched ahead, so the fade never shows a half-loaded image.
 *
 * @param {object} props
 * @param {Array<object>} props.looks          SampleLook[]
 * @param {string} props.collectionSlug        for the "read it in the lookbook" link
 */
export function HeroSlideshow({ looks, collectionSlug }) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const count = looks.length;
  const look = looks[index];
  const playing = !reduceMotion && !stopped && count > 1;

  useEffect(() => {
    if (!playing || held) return undefined;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % count), HERO_SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [playing, held, index, count]);

  useEffect(() => {
    const next = looks[(index + 1) % count]?.images.hero;
    if (!next) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = next.src;
  }, [index, count, looks]);

  if (!look) return null;
  const image = look.images.hero;

  return (
    <figure
      aria-roledescription="carousel"
      aria-label="The ten looks of the collection"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
      }}
    >
      <Link
        to={`/collections/${collectionSlug}?view=editorial#look-${look.number}`}
        className="group relative block aspect-3/4 overflow-hidden rounded-xs bg-sunken sm:aspect-2/3 lg:aspect-1/2"
        aria-label={`Look ${look.number}, ${look.title}: read it in the lookbook`}
      >
        <AnimatePresence initial={false}>
          <motion.img
            key={look.number}
            src={image.src}
            width={image.width}
            height={image.height}
            alt={image.alt}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            decoding="async"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : FADE_S, ease: 'easeInOut' }}
            className="absolute inset-0 size-full object-cover object-top"
          />
        </AnimatePresence>
      </Link>

      <figcaption
        className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
        aria-live={playing && !held ? 'off' : 'polite'}
      >
        <span className="type-serif text-body uppercase tracking-wide">
          Look {look.number} — {look.title}
        </span>
        <span className="type-serif text-label uppercase tracking-wide text-accent-text">
          {seasonLabel(look.season)}
        </span>
      </figcaption>

      <div className="mt-2 flex items-center gap-2">
        {!reduceMotion && count > 1 ? (
          <IconButton
            icon={stopped ? Play : Pause}
            label={stopped ? 'Play the looks' : 'Pause the looks'}
            size="sm"
            onClick={() => setStopped((v) => !v)}
          />
        ) : null}
        <ol className="grid flex-1 grid-cols-10" aria-label="Choose a look">
          {looks.map((item, i) => {
            const current = i === index;
            return (
              <li key={item.number} className="min-w-0">
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Look ${item.number}, ${item.title}`}
                  aria-current={current ? 'true' : undefined}
                  className={cn(
                    'group/dot flex h-11 w-full flex-col items-center justify-center gap-1 rounded-xs text-label tabular transition-colors duration-150',
                    current ? 'text-ink' : 'text-ink-subtle hover:text-ink',
                  )}
                >
                  <span aria-hidden="true">{item.number}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'block h-px w-4 transition-opacity duration-150',
                      current
                        ? 'bg-ink opacity-100'
                        : 'bg-line opacity-0 group-hover/dot:opacity-100',
                    )}
                  />
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </figure>
  );
}
