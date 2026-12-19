import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { Button, IconButton } from '@/components/common';
import { ProjectPreview } from '@/components/preview';
import { resolveStageColor } from '@/engine/garment';
import { useFocusTrap, useHotkeys } from '@/hooks';
import { useCollectionStore } from '@/stores';
import { cn, reportError } from '@/utils';
import { PresentLookText } from './PresentLookText.jsx';

/** Present-mode slides: both views with the look text, then each view large. */
export const PRESENT_SLIDES = Object.freeze([
  { id: 'overview', label: 'Front and back', shortLabel: 'Both' },
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
]);

/** Look number ("03") when the design belongs to a collection, else null. */
function useLookNumber(project) {
  const collections = useCollectionStore((s) => s.collections);
  const collection = (collections ?? []).find((c) => c.projectIds?.includes(project.id)) ?? null;
  if (!collection) return { lookNumber: null, collectionName: null };
  const index = collection.projectIds.indexOf(project.id);
  return { lookNumber: String(index + 1).padStart(2, '0'), collectionName: collection.name };
}

function useFullscreen(ref) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const sync = () =>
      setActive(document.fullscreenElement === ref.current && ref.current !== null);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, [ref]);
  const supported = typeof document !== 'undefined' && document.fullscreenEnabled === true;
  const toggle = useCallback(() => {
    const request = document.fullscreenElement
      ? document.exitFullscreen()
      : ref.current?.requestFullscreen?.();
    // The browser may refuse (iframe policy, no user activation): the page stays a full-window overlay.
    Promise.resolve(request).catch((error) => reportError(error, 'present: fullscreen'));
  }, [ref]);
  return { supported, active, toggle };
}

/** The stage-coloured plate with one or both garment views, rendered by the engine. */
function Plate({ project, slide, garmentName, background, frameWidth }) {
  const views = slide === 'overview' ? ['front', 'back'] : [slide];
  return (
    <div
      className="flex h-full min-h-0 items-center justify-center gap-[3%] px-[4%] py-[3%]"
      style={{ backgroundColor: background }}
    >
      {views.map((viewId) => (
        <figure
          key={viewId}
          className="flex h-full min-h-0 min-w-0 flex-1 items-center justify-center"
        >
          <ProjectPreview
            project={project}
            view={viewId}
            stage="design"
            width={frameWidth}
            alt={`${project.name}: ${garmentName}, ${viewId} view`}
            className="aspect-[4/5] h-full max-h-full w-auto max-w-full"
          />
        </figure>
      ))}
    </div>
  );
}

/**
 * Present mode: a clean, full-screen lookbook page for the open design. Front
 * and back sit side by side on the stage colour next to the look text; the
 * arrow keys step through the slides, Escape exits, and the Fullscreen API is
 * offered when the browser allows it.
 *
 * @param {object} props
 * @param {object} props.project
 * @param {object} props.garment
 * @param {() => void} props.onExit
 */
export function PresentMode({ project, garment, onExit }) {
  const rootRef = useRef(null);
  const titleId = useId();
  const [index, setIndex] = useState(0);
  const [height, setHeight] = useState(() =>
    typeof window === 'undefined' ? 900 : window.innerHeight,
  );
  // Each view's 4:5 frame is about 80 % of the window height tall.
  const frameWidth = Math.round(height * 0.8 * 0.8);
  const { lookNumber, collectionName } = useLookNumber(project);
  const fullscreen = useFullscreen(rootRef);
  const slide = PRESENT_SLIDES[index];

  useFocusTrap(rootRef, { initialFocus: 'container', returnFocus: true });

  useEffect(() => {
    const onResize = () => setHeight(window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const go = useCallback(
    (delta) => setIndex((i) => (i + delta + PRESENT_SLIDES.length) % PRESENT_SLIDES.length),
    [],
  );

  useHotkeys({
    'right, down, pagedown, space': () => go(1),
    'left, up, pageup': () => go(-1),
    home: () => setIndex(0),
    end: () => setIndex(PRESENT_SLIDES.length - 1),
    escape: onExit,
  });

  // A transparent stage presents on ivory (the first stage colour).
  const background = resolveStageColor(project) ?? resolveStageColor({ stage: {} });

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="fixed inset-0 z-[60] bg-app text-ink outline-none"
    >
      {/* paper-grain sets position: relative, so it lives on an inner layer, not the fixed root. */}
      <div className="paper-grain flex h-full min-h-0 flex-col">
        <div className="flex min-h-0 flex-1 flex-col gap-6 p-4 md:flex-row md:gap-10 md:p-10 lg:p-12">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={slide.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'min-h-0 overflow-hidden rounded-xs shadow-hairline',
                slide.id === 'overview'
                  ? 'h-[52%] md:h-auto md:flex-[1.6]'
                  : 'h-[70%] md:h-auto md:flex-[2.4]',
              )}
            >
              <Plate
                project={project}
                slide={slide.id}
                garmentName={garment.name}
                background={background}
                frameWidth={frameWidth}
              />
            </motion.div>
          </AnimatePresence>
          <section
            className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain md:max-w-[34rem] md:py-2"
            aria-live="polite"
          >
            <PresentLookText
              project={project}
              garment={garment}
              lookNumber={lookNumber}
              collectionName={collectionName}
              titleId={titleId}
              viewLabel={slide.id === 'overview' ? null : `${slide.label} view`}
            />
          </section>
        </div>

        <footer className="flex shrink-0 items-center gap-1 border-t border-line px-2 py-2 sm:gap-2 sm:px-4 md:px-10">
          <IconButton
            icon={ChevronLeft}
            label="Previous slide"
            shortcut="left"
            onClick={() => go(-1)}
          />
          <ol className="flex items-center gap-1" aria-label="Slides">
            {PRESENT_SLIDES.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={i === index ? 'step' : undefined}
                  aria-label={s.label}
                  onClick={() => setIndex(i)}
                  className={cn(
                    'min-h-9 whitespace-nowrap rounded-sm px-2 text-label transition-colors duration-150 pointer-coarse:min-h-11 sm:px-2.5',
                    'focus-visible:outline-2 focus-visible:outline-focus',
                    i === index
                      ? 'bg-primary-soft text-primary-text'
                      : 'text-ink-muted hover:text-ink',
                  )}
                >
                  {s.shortLabel ? (
                    <>
                      <span className="sm:hidden">{s.shortLabel}</span>
                      <span className="hidden sm:inline">{s.label}</span>
                    </>
                  ) : (
                    s.label
                  )}
                </button>
              </li>
            ))}
          </ol>
          <IconButton
            icon={ChevronRight}
            label="Next slide"
            shortcut="right"
            onClick={() => go(1)}
          />
          <span className="flex-1" />
          {fullscreen.supported ? (
            <IconButton
              icon={fullscreen.active ? Minimize2 : Maximize2}
              label={fullscreen.active ? 'Leave full screen' : 'Full screen'}
              onClick={fullscreen.toggle}
            />
          ) : null}
          {/* Phones keep the footer on one line: the exit becomes an icon button. */}
          <IconButton
            icon={X}
            label="Exit present mode"
            shortcut="escape"
            variant="secondary"
            onClick={onExit}
            className="sm:hidden"
          />
          <Button
            variant="secondary"
            size="sm"
            icon={X}
            onClick={onExit}
            className="hidden shrink-0 sm:inline-flex"
          >
            Exit
          </Button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
