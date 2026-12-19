import { useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/common';
import { isAutoAdvancing } from '../lib/slideshowState.js';
import { describeSlide } from '../lib/slides.js';
import { useMountFocus } from '../useMountFocus.js';
import { PlaybackButtons, SlideCounter, SlideDots } from './SlideControls.jsx';
import { SlidePlate } from './SlidePlate.jsx';
import { useStagePointer } from './useStagePointer.js';

const isMakeTarget = (node) => Boolean(node?.closest?.('[data-make]'));

/**
 * Step 1 of the visitor flow: the full-screen slideshow of swatches and looks
 * (docs/EXPERIENCE.md §1.1), as a WAI-ARIA carousel. The page owns the state machine;
 * this renders it and reports what the visitor does.
 *
 * @param {object} props
 * @param {import('../lib/slides.js').Slide[]} props.slides
 * @param {object} props.state        slideshow state (lib/slideshowState.js)
 * @param {(action: object) => void} props.dispatch
 * @param {string} props.label        accessible name of the carousel
 * @param {boolean} props.reduced     reduced motion: instant cuts, no drift
 * @param {boolean} props.focusMake   focus "Make something" on mount (coming back from a step)
 */
export function Slideshow({ slides, state, dispatch, label, reduced, focusMake }) {
  const pointer = useStagePointer(dispatch);
  const makeRef = useRef(null);
  useMountFocus(makeRef, focusMake);

  const slide = slides[state.index];
  const playing = state.playing;
  // Announce slide changes the visitor caused; stay quiet while the show turns by itself.
  const live = isAutoAdvancing(state) ? 'off' : 'polite';

  // Focus on the controls holds the show; focus on "Make something" does not, so coming back
  // from the question (focus lands there) lets the show carry on.
  const focusHold = {
    onFocus: (event) => dispatch({ type: isMakeTarget(event.target) ? 'release' : 'hold', reason: 'focus' }),
    onBlur: (event) => {
      const next = event.relatedTarget;
      if (!next || !event.currentTarget.contains(next) || isMakeTarget(next)) {
        dispatch({ type: 'release', reason: 'focus' });
      }
    },
  };

  if (!slide) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className="relative flex h-dvh flex-col overflow-hidden pt-20 sm:pt-24"
    >
      <div className="relative min-h-0 flex-1 touch-pan-y touch-pinch-zoom select-none [container-type:size]" {...pointer}>
        <AnimatePresence initial={false}>
          <SlidePlate
            key={slide.id}
            slide={slide}
            index={state.index}
            total={slides.length}
            reduced={reduced}
            priority={state.index === 0}
          />
        </AnimatePresence>
      </div>

      <div
        className="grid grid-cols-[1fr_auto] items-center gap-y-3 px-4 pb-5 [grid-template-areas:'dots_dots''play_make'] sm:px-7 sm:pb-7 lg:grid-cols-[auto_1fr_auto] lg:gap-x-6 lg:[grid-template-areas:'play_dots_make']"
        {...focusHold}
      >
        <div className="flex items-center gap-3 [grid-area:play]">
          <PlaybackButtons
            playing={playing}
            onTogglePlay={() => dispatch({ type: playing ? 'pause' : 'play' })}
            onPrevious={() => dispatch({ type: 'previous' })}
            onNext={() => dispatch({ type: 'next' })}
          />
          <SlideCounter index={state.index} total={slides.length} className="hidden sm:inline" />
        </div>
        <SlideDots
          slides={slides}
          index={state.index}
          onGoTo={(index) => dispatch({ type: 'goTo', index })}
          className="justify-self-center [grid-area:dots] lg:justify-self-start"
        />
        <Button
          ref={makeRef}
          data-make=""
          variant="secondary"
          iconRight={ArrowRight}
          onClick={() => dispatch({ type: 'ask' })}
          className="justify-self-end [grid-area:make]"
        >
          Make something
        </Button>
      </div>

      <p className="sr-only" aria-live={live} aria-atomic="true">
        {describeSlide(slides, state.index)}
      </p>
    </section>
  );
}
