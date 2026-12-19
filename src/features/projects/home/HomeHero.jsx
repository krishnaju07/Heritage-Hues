import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Button, Reveal, Stagger } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { BRAND } from '@/config/brand.js';
import { clsx as cn } from 'clsx';
import { seasonLabel } from '@/features/collections/lib/looks.js';
import { LivePrintPreview } from './LivePrintPreview.jsx';

/** Set one word of a title in italic, the editorial "second beat" (DESIGN_SYSTEM.md, Type). */
function emphasise(text, word) {
  const at = text.indexOf(word);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <em className="text-accent-text">{word}</em>
      {text.slice(at + word.length)}
    </>
  );
}

/**
 * Home first screen, laid out like a lookbook spread rather than a centred hero: the collection
 * title, subtitle and introduction in a narrow column, a tall look photograph, and a live
 * garment that cycles through the Print Archive.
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
  const facts = [
    { value: collection.looks.length, label: 'looks to remix' },
    { value: collection.archive.length, label: 'archive prints' },
    { value: 'Free', label: 'keepsake downloads' },
  ];

  return (
    <section aria-labelledby="home-title" className="paper-grain overflow-hidden">
      <div
        className={cn(
          SITE_CONTAINER,
          'grid gap-12 pb-16 pt-10 md:pt-14 lg:grid-cols-12 lg:gap-x-8 lg:pb-24',
        )}
      >
        <Stagger className="flex flex-col lg:col-span-5 lg:pt-8" stagger={0.06}>
          <p className="type-eyebrow text-accent-text">
            {BRAND.lookbook} · {collection.designer}
          </p>
          <h1 id="home-title" className="type-serif mt-5 text-display text-balance text-headline">
            {emphasise(collection.name, 'Ajrakh')}
          </h1>
          <p className="type-serif mt-5 text-heading italic text-ink-muted">
            {collection.subtitle}
          </p>
          <span aria-hidden="true" className="mt-8 block h-px w-16 bg-accent" />
          <p className="mt-8 max-w-prose text-lede text-ink-muted">{collection.intro}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button variant="primary" size="lg" iconRight={ArrowRight} onClick={onOpenAtelier}>
              Open the {BRAND.studio}
            </Button>
            <Button variant="secondary" size="lg" icon={ArrowDown} onClick={onRemix}>
              Remix a look
            </Button>
          </div>
          <dl className="mt-12 grid max-w-md grid-cols-3 items-end gap-4 border-t border-line pt-6">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-col-reverse">
                <dt className="mt-2 text-label text-ink-subtle">{fact.label}</dt>
                <dd className="type-serif text-title leading-none tabular">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </Stagger>

        <div className="grid gap-6 sm:grid-cols-12 lg:col-span-7 lg:gap-8">
          <Reveal as="figure" className="sm:col-span-7" delay={0.1}>
            <Link
              to={`/collections/${collection.slug}?view=editorial#look-${look.number}`}
              className="group block overflow-hidden rounded-xl bg-sunken"
            >
              <img
                src={look.images.hero.src}
                width={look.images.hero.width}
                height={look.images.hero.height}
                alt={look.images.hero.alt}
                fetchPriority="high"
                decoding="async"
                className="aspect-4/5 w-full object-cover object-top transition-transform duration-300 ease-out-quint group-hover:scale-102 sm:aspect-2/3"
              />
            </Link>
            <figcaption className="mt-3 flex items-baseline justify-between gap-4">
              <span className="type-serif text-body uppercase tracking-wide">
                Look {look.number} — {look.title}
              </span>
              <span className="type-eyebrow text-accent-text">{seasonLabel(look.season)}</span>
            </figcaption>
          </Reveal>
          <Reveal ref={previewRef} className="scroll-mt-24 sm:col-span-5 sm:pt-24" delay={0.2}>
            <LivePrintPreview
              archive={collection.archive}
              activeNumber={activeNumber}
              onActiveNumberChange={onActiveNumberChange}
              autoplay={autoplay}
              onAutoplayChange={onAutoplayChange}
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
