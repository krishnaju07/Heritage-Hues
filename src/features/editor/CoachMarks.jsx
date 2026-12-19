import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/common';
import { getLibraryTab } from '@/components/library';
import { useEditorStore } from '@/stores';
import { findCoachTarget, placeCoachCard } from './coachPlacement.js';

const CARD_WIDTH = 288;
const RING_PAD = 6;

/** Measures the step's target and keeps the measurement fresh on resize/scroll. */
function useTargetRect(target) {
  const [rect, setRect] = useState(null);
  const measure = useCallback(() => {
    const node = target ? findCoachTarget(target) : null;
    if (!node) {
      setRect(null);
      return;
    }
    const r = node.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [target]);

  useLayoutEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    // Panels animate open after the step changes; measure again once they settle.
    const settle = window.setTimeout(measure, 320);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      window.clearTimeout(settle);
    };
  }, [measure]);

  return rect;
}

/**
 * First-visit coach marks: a highlight ring on the step's target plus a small
 * non-modal card (the studio stays usable, so people can try each step). The
 * card takes focus when a step opens; Escape skips the tour.
 *
 * @param {object} props
 * @param {ReturnType<typeof import('./useOnboarding.js').useOnboarding>} props.onboarding
 */
export function CoachMarks({ onboarding }) {
  const { active, step, index, total, next, back, skip } = onboarding;
  const rect = useTargetRect(active ? step?.target : null);
  const cardRef = useRef(null);
  const [cardHeight, setCardHeight] = useState(180);
  const titleId = useId();
  const bodyId = useId();

  useLayoutEffect(() => {
    if (cardRef.current) setCardHeight(cardRef.current.offsetHeight);
  }, [step, rect]);

  useEffect(() => {
    if (active) cardRef.current?.focus({ preventScroll: true });
  }, [active, index]);

  // "Pick a motif" should open on motifs, not on whichever section was last used.
  useEffect(() => {
    if (!active || step?.target !== 'library') return;
    const editor = useEditorStore.getState();
    if (!getLibraryTab(editor.libraryTab).category) editor.setLibraryTab('ajrakh');
  }, [active, step]);

  // Frame building blocks: each step opens its block, docked beside the rail when there is one.
  useEffect(() => {
    if (!active || !step?.libraryTab) return;
    const editor = useEditorStore.getState();
    editor.setLibraryTab(step.libraryTab);
    if (findCoachTarget(step.target)) editor.setPanel('library', true);
  }, [active, step]);

  if (!active || !step || typeof document === 'undefined') return null;

  const viewport = { width: window.innerWidth, height: window.innerHeight };
  const placement = rect
    ? placeCoachCard(
        rect,
        { width: Math.min(CARD_WIDTH, viewport.width - 24), height: cardHeight },
        viewport,
      )
    : {
        top: viewport.height / 2 - cardHeight / 2,
        left: viewport.width / 2 - CARD_WIDTH / 2,
        side: 'inside',
      };
  const isLast = index === total - 1;

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      skip();
    }
  };

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[70]">
      {rect ? (
        <div
          aria-hidden
          className="absolute rounded-md ring-2 ring-accent ring-offset-2 ring-offset-app transition-[top,left,width,height] duration-200 ease-out-quint motion-reduce:transition-none"
          style={{
            top: rect.top - RING_PAD,
            left: rect.left - RING_PAD,
            width: rect.width + RING_PAD * 2,
            height: rect.height + RING_PAD * 2,
          }}
        />
      ) : null}
      <AnimatePresence mode="wait">
        <motion.section
          key={step.id}
          ref={cardRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          aria-describedby={bodyId}
          tabIndex={-1}
          onKeyDown={onKeyDown}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto absolute rounded-lg border border-line bg-raised p-5 text-ink shadow-pop outline-none focus-visible:ring-2 focus-visible:ring-focus"
          style={{
            top: placement.top,
            left: placement.left,
            width: Math.min(CARD_WIDTH, viewport.width - 24),
          }}
        >
          <p className="type-eyebrow text-accent-text">
            Step {index + 1} of {total}
          </p>
          <h2 id={titleId} className="type-serif mt-1.5 text-heading text-headline">
            {step.title}
          </h2>
          <p id={bodyId} className="mt-2 text-body text-ink-muted">
            {step.body}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={skip}>
              Skip tour
            </Button>
            <span className="flex-1" />
            {index > 0 ? (
              <Button variant="secondary" size="sm" onClick={back}>
                Back
              </Button>
            ) : null}
            <Button variant="primary" size="sm" onClick={next}>
              {isLast ? 'Start designing' : 'Next'}
            </Button>
          </div>
        </motion.section>
      </AnimatePresence>
    </div>,
    document.body,
  );
}
