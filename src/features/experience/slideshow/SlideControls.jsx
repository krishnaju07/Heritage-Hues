import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { IconButton } from '@/components/common';
import { cn } from '@/utils';
import { slideNumber } from '../lib/slides.js';

/** Swatch and look come in pairs: a little more room between pairs shows the rhythm. */
const pairGap = (i) => i > 0 && i % 2 === 0;

/**
 * Pause / play, previous and next. Pause is the visitor's own switch (WCAG 2.2.2): hover,
 * focus and touch only hold the show for a moment.
 */
export function PlaybackButtons({ playing, onTogglePlay, onPrevious, onNext, className }) {
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <IconButton
        icon={playing ? Pause : Play}
        label={playing ? 'Pause the slideshow' : 'Play the slideshow'}
        onClick={onTogglePlay}
      />
      <IconButton icon={ChevronLeft} label="Previous slide" shortcut="left" onClick={onPrevious} />
      <IconButton icon={ChevronRight} label="Next slide" shortcut="right" onClick={onNext} />
    </div>
  );
}

/** "03 / 20" — visual only; the live region says the same in words. */
export function SlideCounter({ index, total, className }) {
  return (
    <span aria-hidden="true" className={cn('tabular text-label text-ink-subtle', className)}>
      {slideNumber(index)} / {slideNumber(total - 1)}
    </span>
  );
}

function Dot({ active }) {
  return (
    <span
      className={cn(
        'block size-1.5 rounded-full border transition-[transform,background-color] duration-150 ease-out-quint',
        active ? 'scale-150 border-ink bg-ink' : 'border-ink-subtle bg-transparent group-hover/dot:bg-ink-subtle',
      )}
    />
  );
}

/**
 * Dot indicators. With a fine pointer each dot is a labelled button (24 px target); on touch
 * screens, where twenty 44 px targets cannot fit, they are a quiet position indicator and
 * swipe and the arrows move the show.
 *
 * @param {object} props
 * @param {import('../lib/slides.js').Slide[]} props.slides
 * @param {number} props.index
 * @param {(index: number) => void} props.onGoTo
 */
export function SlideDots({ slides, index, onGoTo, className }) {
  return (
    <div className={cn('flex items-center', className)}>
      <div role="group" aria-label="Choose a slide" className="flex items-center pointer-coarse:hidden">
        {slides.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Slide ${i + 1}: ${slide.caption}`}
            aria-current={i === index ? 'true' : undefined}
            onClick={() => onGoTo(i)}
            className={cn('group/dot grid size-6 place-items-center rounded-full', pairGap(i) && 'ml-1')}
          >
            <Dot active={i === index} />
          </button>
        ))}
      </div>
      <div aria-hidden="true" className="hidden items-center gap-1.5 pointer-coarse:flex">
        {slides.map((slide, i) => (
          <span key={slide.id} className={cn(pairGap(i) && 'ml-1')}>
            <Dot active={i === index} />
          </span>
        ))}
      </div>
    </div>
  );
}
