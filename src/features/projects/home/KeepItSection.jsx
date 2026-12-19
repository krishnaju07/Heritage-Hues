import { ArrowRight } from 'lucide-react';
import { Button, Reveal, Stagger } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { KEEPSAKE_FORMATS } from '@/assets/keepsakes/formats.js';
import { BRAND } from '@/config/brand.js';
import { clsx as cn } from 'clsx';
import { KeepsakeShape } from './KeepsakeShape.jsx';

/** The six keepsakes shown on Home, in the order they are laid out on the table. */
const SHOWN = ['bookmark', 'postcard', 'mini-print', 'magnet', 'wallpaper', 'social-card'];
/** Archive print used to illustrate each keepsake. */
const PRINT_FOR = {
  bookmark: '09',
  postcard: '07',
  'mini-print': '05',
  magnet: '06',
  wallpaper: '04',
  'social-card': '01',
};

/**
 * "Keep it": what a visitor can take home from the Atelier. Each keepsake is drawn to scale
 * with a real archive print; the copy states plainly that downloads are free.
 *
 * @param {object} props
 * @param {Array<object>} props.archive         ArchivePattern[] (for the illustrations)
 * @param {() => void} props.onStart            opens the new-design dialog
 */
export function KeepItSection({ archive, onStart }) {
  const imageFor = (id) =>
    archive.find((p) => p.number === PRINT_FOR[id])?.image ?? archive[0]?.image;
  const formats = SHOWN.map((id) => KEEPSAKE_FORMATS.find((f) => f.id === id)).filter(Boolean);

  return (
    <section aria-labelledby="home-keep" className="py-16 md:py-24">
      <div className={cn(SITE_CONTAINER, 'grid gap-12 lg:grid-cols-12')}>
        <Reveal as="header" className="lg:col-span-4">
          <p className="type-eyebrow text-ink-subtle">Free keepsakes</p>
          <h2 id="home-keep" className="type-serif mt-3 text-title text-headline">
            Keep <em>it</em>
          </h2>
          <p className="mt-4 max-w-md text-body text-ink-muted">
            When a design feels right, take it with you. Every keepsake is a free download made from
            your own design, with a small {BRAND.product} mark, sized for printing at home or
            sharing on your phone.
          </p>
          <Button variant="primary" className="mt-8" iconRight={ArrowRight} onClick={onStart}>
            Design yours
          </Button>
        </Reveal>

        <Stagger
          as="ul"
          itemAs="li"
          inView
          itemClassName="grid justify-items-center gap-5 text-center"
          className="grid grid-cols-2 items-end gap-x-6 gap-y-12 [--keepsake-mm:0.95px] sm:grid-cols-3 lg:col-span-8 lg:[--keepsake-mm:1.05px]"
          aria-label="Keepsake formats"
        >
          {formats.map((format) => (
            <div key={format.id} className="contents">
              <div className="flex min-h-56 items-end" aria-hidden="true">
                <KeepsakeShape format={format} image={imageFor(format.id)} />
              </div>
              <div>
                <h3 className="type-serif text-lede">{format.name}</h3>
                <p className="text-label text-ink-subtle tabular">{format.sizeLabel}</p>
                <p className="mx-auto mt-1 max-w-56 text-label text-ink-muted">
                  {format.description}
                </p>
              </div>
            </div>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
