import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/utils';
import { Reveal, Stagger } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { buildExtraUrl } from '../lib/studioLinks.js';

/**
 * The studio extras (archive prints carried onto drapes the looks do not show), each a link
 * that opens it in the Atelier as a new design.
 * @param {{ extras: Array<{ id: string, title: string, archiveNumber: string }> }} props
 */
function ExtrasLinks({ extras }) {
  if (!extras.length) return null;
  return (
    <div className="mt-8 border-t border-line pt-5">
      <p className="text-label text-ink-subtle">
        Two prints also continue onto drapes the looks do not show:
      </p>
      <ul className="mt-3 grid gap-2">
        {extras.map((extra) => (
          <li key={extra.id}>
            <Link
              to={buildExtraUrl(extra.id)}
              className="group grid min-h-11 content-center gap-0.5 rounded-xs py-1"
            >
              <span className="inline-flex items-center gap-1 text-body font-medium text-primary-text">
                <span className="underline decoration-line-strong underline-offset-4 transition-colors duration-150 group-hover:decoration-current">
                  {extra.title}
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  size={14}
                  strokeWidth={1.75}
                  className="shrink-0"
                />
              </span>
              <span className="text-label text-ink-subtle">
                From Pattern {extra.archiveNumber}, opens as a new design
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * "The Print Archive": the ten swatches from the lookbook. Each swatch is a button that
 * dresses the live garment in the hero with that print (and brings the hero back into view).
 *
 * @param {object} props
 * @param {Array<{ number: string, name: string, image: object }>} props.archive
 * @param {Array<object>} [props.extras]      STUDIO_EXTRAS, linked under the introduction
 * @param {string|null} props.activeNumber   archive number currently on the live garment
 * @param {(number: string) => void} props.onTry
 */
export function PrintArchiveStrip({ archive, extras = [], activeNumber, onTry }) {
  return (
    <section aria-labelledby="home-archive" className="py-16 md:py-24">
      <div className={cn(SITE_CONTAINER, 'grid gap-8 md:grid-cols-12')}>
        <Reveal as="header" className="md:col-span-4">
          <p className="type-eyebrow text-ink-subtle">Ten prints, recreated as vector repeats</p>
          <h2 id="home-archive" className="type-serif mt-3 text-title text-headline">
            The Print Archive
          </h2>
          <p className="mt-4 max-w-sm text-body text-ink-muted">
            Every pattern from the collection is in the Atelier as an editable repeat: change its
            colours, scale and spacing, or lay it on any garment. Choose one to see it on the
            garment above.
          </p>
          <ExtrasLinks extras={extras} />
        </Reveal>
        <Stagger
          as="ol"
          itemAs="li"
          inView
          stagger={0.04}
          className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-5 md:col-span-8"
        >
          {archive.map((pattern) => {
            const active = pattern.number === activeNumber;
            return (
              <button
                key={pattern.number}
                type="button"
                aria-pressed={active}
                onClick={() => onTry(pattern.number)}
                className="group grid w-full gap-2 rounded-sm text-left"
              >
                <span
                  className={cn(
                    'relative block aspect-square overflow-hidden rounded-xs shadow-hairline transition-transform duration-200 ease-out-quint group-hover:-translate-y-0.5',
                    active && 'ring-2 ring-primary ring-offset-2 ring-offset-app',
                  )}
                >
                  <img
                    src={pattern.image.src}
                    width={pattern.image.width}
                    height={pattern.image.height}
                    alt={pattern.image.alt}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                </span>
                <span className="type-serif text-body text-ink">Pattern {pattern.number}</span>
                <span className="-mt-1.5 text-label text-ink-subtle">
                  {pattern.name}
                  {active ? <span className="sr-only"> (on the garment now)</span> : null}
                </span>
              </button>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
