import { motion, useIsPresent } from 'framer-motion';
import { cn } from '@/utils';

/*
 * Plate sizes in the stage's container units (the stage is a size container), so a plate
 * always fits between the header and the controls at every viewport.
 */
const CAPTION_ROOM = '4.75rem';
const SIDE_ROOM = '2.5rem';
/** Looks: tall photographs, never taller than this. */
const LOOK_MAX_HEIGHT = '780px';
/** Swatches sit on a mount, which keeps the small archive photos close to their own size. */
const MOUNT_MAX = '28rem';

const CROSSFADE_S = 1.1;
const CROSSFADE_EASE = [0.4, 0, 0.2, 1];
/** Scale drift across one slide's time on screen (a little longer, so it never stops visibly). */
const DRIFT = { scale: 1.045, duration: 6.5 };

function plateStyle(slide) {
  const { width, height } = slide.image;
  if (slide.kind === 'look') {
    const ratio = (width / height).toFixed(4);
    return {
      width: `min(calc((100cqh - ${CAPTION_ROOM}) * ${ratio}), calc(100cqw - ${SIDE_ROOM}), calc(${LOOK_MAX_HEIGHT} * ${ratio}))`,
      aspectRatio: `${width} / ${height}`,
    };
  }
  return {
    width: `min(calc(100cqh - ${CAPTION_ROOM}), calc(100cqw - ${SIDE_ROOM}), ${MOUNT_MAX})`,
    aspectRatio: '1 / 1',
  };
}

/**
 * One slide: a look photograph as a tall plate, or a Print Archive swatch on a paper mount,
 * with its one-line caption. Crossfades in and out (instant for reduced motion); the image
 * drifts very slightly larger while it is on screen (none for reduced motion).
 *
 * @param {object} props
 * @param {import('../lib/slides.js').Slide} props.slide
 * @param {number} props.index
 * @param {number} props.total
 * @param {boolean} props.reduced
 * @param {boolean} [props.priority]  first slide of the page: fetch the image first
 */
export function SlidePlate({ slide, index, total, reduced, priority = false }) {
  // The leaving slide stays mounted while it fades: hide it from assistive tech and pointers.
  const present = useIsPresent();
  const isLook = slide.kind === 'look';
  const { image } = slide;

  return (
    <motion.figure
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}`}
      aria-hidden={present ? undefined : true}
      className={cn('absolute inset-0 m-0 flex flex-col items-center justify-center', !present && 'pointer-events-none')}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : CROSSFADE_S, ease: CROSSFADE_EASE }}
    >
      <div
        data-plate={present ? 'active' : undefined}
        className={cn('relative', isLook ? 'bg-sunken' : 'bg-surface shadow-hairline')}
        style={plateStyle(slide)}
      >
        {/* The mount is square, so an 11% inset is an even margin on every side. */}
        <div className={cn('absolute overflow-hidden', isLook ? 'inset-0' : 'inset-[11%]')}>
          <motion.img
            src={image.src}
            width={image.width}
            height={image.height}
            alt={image.alt}
            decoding="async"
            fetchPriority={priority ? 'high' : undefined}
            draggable={false}
            className="size-full select-none object-cover"
            initial={{ scale: 1 }}
            animate={reduced ? { scale: 1 } : { scale: DRIFT.scale }}
            transition={reduced ? { duration: 0 } : { duration: DRIFT.duration, ease: 'linear' }}
          />
        </div>
      </div>
      <figcaption className="mt-5 flex max-w-[calc(100%-2.5rem)] flex-wrap items-baseline justify-center gap-x-3 gap-y-0.5 text-center">
        <span className="sr-only">{slide.caption}</span>
        <span aria-hidden="true" className="type-eyebrow text-accent-text">
          {slide.label}
        </span>
        <span aria-hidden="true" className="type-serif text-lede italic text-headline">
          {slide.title}
        </span>
      </figcaption>
    </motion.figure>
  );
}
