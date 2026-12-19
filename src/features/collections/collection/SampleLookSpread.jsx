import { Shuffle, Sparkles } from 'lucide-react';
import { Reveal, Button } from '@/components/common';
import { buildCreateUrl, buildRemixUrl } from '@/features/projects';
import { FEATURES } from '@/config/brand.js';
import { cn } from '@/utils';
import { LookCopy } from './LookCopy.jsx';

function Photo({ image, className, priority = false }) {
  return (
    <img
      src={image.src}
      width={image.width}
      height={image.height}
      alt={image.alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('w-full bg-sunken object-cover', className)}
    />
  );
}

/**
 * One sample look as a lookbook spread (modelled on the PDF pages): the full-length plate,
 * then the copy, the portrait and two supporting photographs. Odd and even spreads mirror.
 *
 * @param {{ look: object, index: number }} props   look = SampleLook
 */
export function SampleLookSpread({ look, index }) {
  const mirrored = index % 2 === 1;
  const headingId = `look-${look.number}-heading`;
  return (
    <Reveal
      as="article"
      id={`look-${look.number}`}
      aria-labelledby={headingId}
      className="scroll-mt-24 grid gap-8 border-t border-line py-14 first:border-t-0 first:pt-10 md:grid-cols-12 md:first:pt-12 md:gap-10 md:py-20"
    >
      <div className={cn('md:col-span-5', mirrored && 'md:order-2 md:col-start-8')}>
        <Photo
          image={look.images.hero}
          priority={index === 0}
          className="aspect-1/2 max-h-208 object-top"
        />
      </div>
      <div
        className={cn(
          'grid content-start gap-8 md:col-span-7',
          mirrored && 'md:order-1 md:col-span-6 md:col-start-1',
        )}
      >
        <LookCopy
          number={look.number}
          title={look.title}
          headingId={headingId}
          description={look.description}
          fabric={look.fabric}
          details={look.details}
          season={look.season}
        >
          {FEATURES.garmentStudio ? (
            <Button variant="primary" icon={Shuffle} to={buildRemixUrl(look.number)}>
              Remix this look
            </Button>
          ) : (
            <Button
              variant="primary"
              icon={Sparkles}
              to={buildCreateUrl({ lookNumber: look.number })}
              aria-label={`Make it yours: look ${look.number}, ${look.title}`}
            >
              Make it yours
            </Button>
          )}
        </LookCopy>
        <Photo image={look.images.portrait} className="aspect-4/3" />
        <div className="grid grid-cols-2 gap-4">
          <Photo image={look.images.detail} className="aspect-3/4" />
          <Photo image={look.images.walk} className="aspect-3/4" />
        </div>
      </div>
    </Reveal>
  );
}
