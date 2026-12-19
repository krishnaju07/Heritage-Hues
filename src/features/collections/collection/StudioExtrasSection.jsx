import { Sparkles, SquareArrowOutUpRight } from 'lucide-react';
import { Button } from '@/components/common';
import { buildCreateUrl, buildExtraUrl } from '@/features/projects';
import { FEATURES } from '@/config/brand.js';
import { getGarment } from '@/assets/garments';

/**
 * "Beyond the ten looks": the studio extras, two archive prints carried onto drapes the looks do
 * not show. Each row has the print swatch, the design's story and a way into the Atelier.
 *
 * @param {object} props
 * @param {Array<object>} props.extras   STUDIO_EXTRAS
 * @param {string} [props.studio]        studio name for the action label
 */
export function StudioExtrasSection({ extras, studio = 'Atelier' }) {
  if (!extras.length) return null;
  return (
    <section
      id="studio-extras"
      aria-labelledby="studio-extras-title"
      className="scroll-mt-24 border-t border-line py-16 md:py-20"
    >
      <div className="grid gap-8 md:grid-cols-12">
        <header className="md:col-span-4">
          <p className="type-eyebrow text-ink-subtle">Studio extras</p>
          <h2 id="studio-extras-title" className="type-serif mt-3 text-title text-headline">
            Beyond the ten <em>looks</em>
          </h2>
          <p className="mt-4 max-w-sm text-body text-ink-muted">
            Two prints from the archive, continued onto drapes the collection does not show.
            {FEATURES.garmentStudio
              ? ` Open either in the ${studio} as a design of your own.`
              : ' Make a keepsake with either print.'}
          </p>
        </header>
        <ul className="grid content-start md:col-span-8">
          {extras.map((extra) => {
            const garment = getGarment(extra.remix.garmentId)?.name;
            return (
              <li
                key={extra.id}
                className="flex flex-col gap-5 border-t border-line py-6 first:border-t-0 first:pt-0 sm:flex-row sm:gap-6"
              >
                <img
                  src={extra.image.src}
                  width={extra.image.width}
                  height={extra.image.height}
                  alt={extra.image.alt}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square w-32 shrink-0 rounded-xs object-cover shadow-hairline"
                />
                <div className="grid min-w-0 content-start gap-2">
                  <p className="type-eyebrow text-accent-text">
                    Pattern {extra.archiveNumber}
                    {garment ? ` · ${garment}` : ''}
                  </p>
                  <h3 className="type-serif text-heading">{extra.title}</h3>
                  <p className="max-w-prose text-body text-ink-muted">{extra.description}</p>
                  {FEATURES.garmentStudio ? (
                    <Button
                      className="mt-2 justify-self-start"
                      icon={SquareArrowOutUpRight}
                      to={buildExtraUrl(extra.id)}
                      aria-label={`Open ${extra.title} in the ${studio}`}
                    >
                      Open in the {studio}
                    </Button>
                  ) : (
                    <Button
                      className="mt-2 justify-self-start"
                      icon={Sparkles}
                      to={buildCreateUrl({ printId: extra.remix.printPresetId })}
                      aria-label={`Make it yours: ${extra.title}`}
                    >
                      Make it yours
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
