import { BrandMark } from '@/components/brand';
import { SITE_CONTAINER } from '@/components/layout/site';
import { NILAYA } from '@/assets/brand';
import { BRAND } from '@/config/brand.js';
import { cn } from '@/utils';
import { splitLastWord } from '../lib/editorialText.js';

/** The tagline with its last word as the italic second beat ("rough becomes *remarkable*"). */
function Tagline({ text }) {
  const { lead, last } = splitLastWord(text);
  return (
    <>
      {lead}
      <em className="text-primary-text">{last}</em>
    </>
  );
}

/** Home's short closing note: the open-door mark, the studio's name and its tagline. */
export function AboutNilaya() {
  return (
    <section aria-labelledby="home-about" className="border-t border-line py-14 md:py-20">
      <div className={cn(SITE_CONTAINER, 'flex flex-wrap items-center gap-x-8 gap-y-5')}>
        <BrandMark size={56} />
        <div>
          <p className="type-eyebrow text-ink-subtle">{BRAND.umbrella}</p>
          <h2 id="home-about" className="type-serif mt-2 text-title text-headline">
            <Tagline text={NILAYA.tagline} />
          </h2>
        </div>
      </div>
    </section>
  );
}
