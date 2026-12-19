import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { IconButton } from '@/components/common';
import { GarmentPreview } from '@/components/preview';
import { SITE_CONTAINER } from '@/components/layout/site';
import { GARMENTS } from '@/assets/garments';
import { clsx as cn } from 'clsx';
import { buildNewDesignUrl } from '../lib/studioLinks.js';

/**
 * "Start with a garment": the ten garment flats as a scrollable strip. Each tile opens a new
 * design on that garment in the Atelier.
 */
export function GarmentStrip() {
  const stripRef = useRef(null);

  const scrollByTile = (direction) => {
    const strip = stripRef.current;
    const tile = strip?.querySelector('li');
    if (!strip || !tile) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = (tile.getBoundingClientRect().width + 16) * 2;
    strip.scrollBy({ left: direction * step, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <section aria-labelledby="home-garments" className="py-16 md:py-20">
      <div className={cn(SITE_CONTAINER, 'flex flex-wrap items-end justify-between gap-6')}>
        <div className="max-w-xl">
          <p className="type-eyebrow text-ink-subtle">Ten silhouettes</p>
          <h2 id="home-garments" className="type-serif mt-3 text-title text-headline">
            Start with a <em>garment</em>
          </h2>
          <p className="mt-4 text-body text-ink-muted">
            Choose a flat to dress. Every region, border and motif on it is yours to change.
          </p>
        </div>
        <div className="flex gap-2">
          <IconButton icon={ArrowLeft} label="Previous garments" onClick={() => scrollByTile(-1)} />
          <IconButton icon={ArrowRight} label="More garments" onClick={() => scrollByTile(1)} />
        </div>
      </div>
      <ul
        ref={stripRef}
        className="scrollbar-none mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 sm:scroll-px-8 sm:px-8 lg:scroll-px-12 lg:px-12 xl:px-[max(3rem,calc((100vw-80rem)/2+3rem))]"
      >
        {GARMENTS.map((garment) => (
          <li key={garment.id} className="w-40 shrink-0 snap-start sm:w-48">
            <Link
              to={buildNewDesignUrl({ garmentId: garment.id })}
              className="group grid gap-3 rounded-md"
              aria-label={`Design a ${garment.name.toLowerCase()}`}
            >
              <span className="block overflow-hidden rounded-md border border-line bg-surface transition-[border-color,transform] duration-200 ease-out-quint group-hover:-translate-y-0.5 group-hover:border-line-strong">
                <GarmentPreview garmentId={garment.id} alt="" className="aspect-4/5 w-full p-3" />
              </span>
              <span>
                <span className="type-serif block text-lede">{garment.name}</span>
                <span className="block text-label text-ink-subtle">{garment.category}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
