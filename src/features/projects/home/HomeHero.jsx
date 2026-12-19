import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Button } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { BRAND } from '@/config/brand.js';
import { cn } from '@/utils';
import { seasonLabel } from '@/features/collections/lib/looks.js';
import { LivePrintPreview } from './LivePrintPreview.jsx';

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
 * The collection title broken as on the lookbook cover: first word, middle words, last word
 * ("Where / Ajrakh Meets / Kalamkari"). Short titles stay on one line.
 */
function coverLines(title) {
  const words = title.split(/\s+/).filter(Boolean);
  if (words.length < 3) return [title];
  return [words[0], words.slice(1, -1).join(' '), words[words.length - 1]];
}

/**
 * Home first screen, laid out as the lookbook's cover spread rather than a centred hero: the
 * collection title across the top, the introduction in a narrow column, a live garment inset
 * that cycles through the Print Archive, and the full-length Look 01 plate. It renders without
 * an entrance animation: the welcome door and the room-to-room frame are the arrival motion.
 *
 * @param {object} props
 * @param {object} props.collection          SAMPLE_COLLECTION
 * @param {string} props.activeNumber        archive number on the live garment
 * @param {(n: string) => void} props.onActiveNumberChange
 * @param {boolean} props.autoplay
 * @param {(on: boolean) => void} props.onAutoplayChange
 * @param {() => void} props.onOpenAtelier   opens the new-design dialog
 * @param {() => void} props.onRemix         scrolls to the looks rail
 * @param {{ current: HTMLElement|null }} [props.previewRef]
 */
export function HomeHero({
  collection,
  activeNumber,
  onActiveNumberChange,
  autoplay,
  onAutoplayChange,
  onOpenAtelier,
  onRemix,
  previewRef,
}) {
  const look = collection.looks[0];

  return (
    <section aria-labelledby="home-title" className="paper-grain overflow-hidden">
      <div
        className={cn(
          SITE_CONTAINER,
          'grid gap-x-6 gap-y-10 pb-16 pt-10 sm:grid-cols-12 md:pt-14 lg:gap-x-8 lg:pb-24',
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

        <div className="sm:col-span-12 lg:col-span-4 lg:row-start-2">
          <span aria-hidden="true" className="block h-px w-16 bg-accent" />
          <p className="mt-6 max-w-prose text-lede text-ink-muted">{collection.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="primary" size="lg" iconRight={ArrowRight} onClick={onOpenAtelier}>
              Open the {BRAND.studio}
            </Button>
            <Button variant="secondary" size="lg" icon={ArrowDown} onClick={onRemix}>
              Remix a look
            </Button>
          </div>
          <p className="mt-8 text-label text-ink-subtle">
            {collection.looks.length} looks to remix · {collection.archive.length} archive prints ·
            free keepsake downloads
          </p>
        </div>

        <figure className="sm:col-span-7 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
          <Link
            to={`/collections/${collection.slug}?view=editorial#look-${look.number}`}
            className="group block overflow-hidden rounded-xs bg-sunken"
            aria-label={`Look ${look.number}, ${look.title}: read it in the lookbook`}
          >
            <img
              src={look.images.hero.src}
              width={look.images.hero.width}
              height={look.images.hero.height}
              alt={look.images.hero.alt}
              fetchPriority="high"
              decoding="async"
              className="aspect-3/4 w-full object-cover object-top transition-transform duration-300 ease-out-quint group-hover:scale-102 sm:aspect-2/3 lg:aspect-1/2"
            />
          </Link>
          <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="type-serif text-body uppercase tracking-wide">
              Look {look.number} — {look.title}
            </span>
            <span className="type-serif text-label uppercase tracking-wide text-accent-text">
              {seasonLabel(look.season)}
            </span>
          </figcaption>
        </figure>

        <div
          ref={previewRef}
          className="scroll-mt-24 sm:col-span-5 lg:col-span-3 lg:col-start-5 lg:row-start-2"
        >
          <LivePrintPreview
            archive={collection.archive}
            activeNumber={activeNumber}
            onActiveNumberChange={onActiveNumberChange}
            autoplay={autoplay}
            onAutoplayChange={onAutoplayChange}
          />
        </div>
      </div>
    </section>
  );
}
