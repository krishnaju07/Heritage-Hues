import { BrandMark } from '@/components/brand';
import { SITE_CONTAINER } from '@/components/layout/site';
import { DOOR_VALUES, NILAYA } from '@/assets/brand';
import { BRAND } from '@/config/brand.js';
import { cn } from '@/utils';

/** The tagline with its last word as the italic second beat ("rough becomes *remarkable*"). */
function Tagline({ text }) {
  const at = text.lastIndexOf(' ');
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at + 1)}
      <em className="text-primary-text">{text.slice(at + 1)}</em>
    </>
  );
}

/**
 * About Nilaya Creative, Home's closing note: the open-door mark and what it stands for, the
 * studio's tagline, and the three values from the brand sheet as a numbered editorial list.
 */
export function AboutNilaya() {
  return (
    <section aria-labelledby="home-about" className="border-t border-line py-16 md:py-24">
      <div className={cn(SITE_CONTAINER, 'grid gap-12 md:grid-cols-12 md:gap-8')}>
        <div className="md:col-span-5">
          <BrandMark size={72} />
          <p className="type-eyebrow mt-8 text-ink-subtle">About {BRAND.umbrella}</p>
          <h2 id="home-about" className="type-serif mt-3 text-title text-headline">
            <Tagline text={NILAYA.tagline} />
          </h2>
          <p className="mt-5 max-w-md text-body text-ink-muted">
            {BRAND.product} is made by {BRAND.umbrella}. Our mark is an open door, because everyone
            is welcome here. Its frame tells you that you are in the right place: from here you
            simply move from room to room.
          </p>
        </div>
        <ol
          className="grid content-start md:col-span-6 md:col-start-7"
          aria-label="What the door stands for"
        >
          {DOOR_VALUES.map((value, index) => (
            <li key={value.title} className="flex gap-4 border-t border-line py-6 last:border-b">
              <span
                aria-hidden="true"
                className="type-serif w-10 shrink-0 text-heading text-ink-subtle tabular"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0">
                <h3 className="type-serif text-heading text-headline">{value.title}</h3>
                <p className="mt-1 text-body text-ink-muted">{value.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
