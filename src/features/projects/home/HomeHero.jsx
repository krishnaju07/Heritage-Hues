import { ArrowDown, ArrowRight } from 'lucide-react';
import { Button } from '@/components/common';
import { CREATE_PATH, SITE_CONTAINER } from '@/components/layout/site';
import { BRAND } from '@/config/brand.js';
import { cn } from '@/utils';
import { coverLines } from '../lib/editorialText.js';
import { HeroSlideshow } from './HeroSlideshow.jsx';

/** Set one word of a line in italic, the editorial "second beat" (DESIGN_SYSTEM.md, Type). */
function emphasise(text, word) {
  const at = text.indexOf(word);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <em className="text-primary-text">{word}</em>
      {text.slice(at + word.length)}
    </>
  );
}

/**
 * Home first screen, laid out as the lookbook's cover spread: the collection title, subtitle and
 * introduction on the left, and the ten looks as a slideshow on the right (docs/EXPERIENCE.md §0).
 * It renders without an entrance animation: the welcome door is the arrival motion.
 *
 * @param {object} props
 * @param {object} props.collection   SAMPLE_COLLECTION
 * @param {() => void} props.onPlay   scrolls to "Play with the possibilities"
 */
export function HomeHero({ collection, onPlay }) {
  return (
    <section aria-labelledby="home-title" className="paper-grain overflow-hidden">
      <div
        className={cn(
          SITE_CONTAINER,
          'grid gap-x-6 gap-y-10 pb-16 pt-10 sm:grid-cols-12 md:pt-14 lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:pb-24',
        )}
      >
        <header className="sm:col-span-12 lg:col-span-7 lg:row-start-1">
          <p className="type-eyebrow text-accent-text">
            {BRAND.lookbook} · {collection.designer}
          </p>
          <h1 id="home-title" className="type-serif mt-5 text-display text-headline">
            {coverLines(collection.name).map((line) => (
              <span key={line} className="block">
                {emphasise(line, 'Ajrakh')}
              </span>
            ))}
          </h1>
          <p className="type-serif mt-5 text-heading italic text-ink-muted">
            {collection.subtitle}
          </p>
        </header>

        <div className="sm:col-span-12 lg:col-span-6 lg:row-start-2 lg:self-start">
          <span aria-hidden="true" className="block h-px w-16 bg-accent" />
          <p className="mt-6 max-w-prose text-lede text-ink-muted">{collection.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="primary" size="lg" iconRight={ArrowRight} to={CREATE_PATH}>
              Start creating
            </Button>
            <Button variant="secondary" size="lg" icon={ArrowDown} onClick={onPlay}>
              Play with the possibilities
            </Button>
          </div>
        </div>

        <div className="sm:col-span-8 sm:col-start-3 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
          <HeroSlideshow looks={collection.looks} collectionSlug={collection.slug} />
        </div>
      </div>
    </section>
  );
}
