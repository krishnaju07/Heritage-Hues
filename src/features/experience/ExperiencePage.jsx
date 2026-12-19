import { useReducer, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useSearchParams } from 'react-router-dom';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';
import { useReducedMotionSafe } from '@/components/common';
import { useDocumentTitle } from '@/components/layout/site';
import { BRAND, TITLE_SUFFIX } from '@/config/brand.js';
import { ExperienceHeader } from './ExperienceHeader.jsx';
import { FrameChooser } from './frames/FrameChooser.jsx';
import { readExperienceParams } from './lib/experienceUrls.js';
import { STEPS, createSlideshowState, slideshowReducer } from './lib/slideshowState.js';
import { buildSlides } from './lib/slides.js';
import { MakeQuestion } from './question/MakeQuestion.jsx';
import { Slideshow } from './slideshow/Slideshow.jsx';
import { useSlideshowEffects } from './slideshow/useSlideshowEffects.js';
import { useExperienceKeys } from './useExperienceKeys.js';
import { useStepInUrl } from './useStepInUrl.js';

const SLIDES = buildSlides(SAMPLE_COLLECTION);
const CAROUSEL_LABEL = `${BRAND.lookbook} — ${SAMPLE_COLLECTION.name}`;

/**
 * Route "/create": the minimal visitor flow (docs/EXPERIENCE.md §0, §1). It opens at the
 * question "Want to make something of your own?"; "Yes" leads to the keepsake frames, each a
 * link into the frame studio; "Keep looking" to a full-screen slideshow of Print Archive
 * swatches and lookbook looks, which comes back to the question.
 *
 * URL: `?look=0X` or `?print=<print preset id>` open the chooser dressed in them and are
 * passed on to `/studio/new?garment=<frame id>&look=…&print=…`; `?step=ask|choose|show` asks
 * for a step explicitly (see lib/experienceUrls.js).
 */
export default function ExperiencePage() {
  useDocumentTitle('Make a keepsake');
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { step: urlStep, entry, lookNumber, printId } = readExperienceParams(searchParams);
  const { reduced, transition } = useReducedMotionSafe();

  // While this page leaves through the doorframe it still renders, under the next room's URL.
  const [ownPath] = useState(location.pathname);
  const active = location.pathname === ownPath;

  const [state, dispatch] = useReducer(
    slideshowReducer,
    { count: SLIDES.length, autoplay: !reduced, step: urlStep },
    createSlideshowState,
  );
  useSlideshowEffects({ state, dispatch, slides: SLIDES, reduced });
  useExperienceKeys(state.step, dispatch, active);
  useStepInUrl({ step: state.step, urlStep, entry, setSearchParams, dispatch, enabled: active });

  const backToShow = () => dispatch({ type: 'return' });

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-app text-ink">
      <h1 className="sr-only">{TITLE_SUFFIX}</h1>
      {state.step !== STEPS.choose ? (
        <button
          type="button"
          onClick={() => dispatch({ type: 'choose' })}
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-30 focus:inline-flex focus:h-11 focus:items-center focus:rounded-sm focus:bg-raised focus:px-4 focus:text-body focus:text-ink focus:shadow-pop"
        >
          Skip to making a keepsake
        </button>
      ) : null}
      <ExperienceHeader />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={state.step}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={transition('slow')}
        >
          {state.step === STEPS.show ? (
            <Slideshow
              slides={SLIDES}
              state={state}
              dispatch={dispatch}
              label={CAROUSEL_LABEL}
              reduced={reduced}
              focusMake={state.moved}
            />
          ) : state.step === STEPS.ask ? (
            <MakeQuestion
              onYes={() => dispatch({ type: 'choose' })}
              onKeepLooking={backToShow}
              autoFocus={state.moved}
            />
          ) : (
            <FrameChooser
              lookNumber={lookNumber}
              printId={printId}
              onKeepLooking={backToShow}
              autoFocus={state.moved}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
