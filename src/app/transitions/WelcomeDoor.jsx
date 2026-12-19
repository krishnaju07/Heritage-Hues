import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { DOOR_MARK } from '@/assets/brand/doorMark.js';
import { BRAND } from '@/config/brand.js';

const SESSION_KEY = 'hues:welcomed';
const EASE = [0.22, 1, 0.36, 1];

/** Opening as a fraction of the mark, for placing the door leaf over the doorway. */
const { opening, width: MARK_W, height: MARK_H } = DOOR_MARK;
const DOOR_BOX = {
  left: `${(opening.x / MARK_W) * 100}%`,
  top: `${(opening.y / MARK_H) * 100}%`,
  width: `${(opening.width / MARK_W) * 100}%`,
  height: `${(opening.height / MARK_H) * 100}%`,
};

/**
 * The arrival intro is off: the client asked for the door animation only when someone chooses
 * to create (that walk lives in RoomTransition). It can still be previewed with ?welcome=1.
 */
function shouldWelcome() {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('welcome') === '1';
}

function markWelcomed() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // Private mode without storage: the welcome simply may play again.
  }
}

/**
 * "Everyone is welcome": once per visit the Nilaya Creative door swings open in
 * its frame and the site appears through the doorway (docs/DESIGN_SYSTEM.md).
 * Click, any key or the Skip button ends it at once.
 */
export function WelcomeDoor() {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(shouldWelcome);
  const [phase, setPhase] = useState('frame');

  const finish = useCallback(() => {
    markWelcomed();
    setVisible(false);
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    const timings = reducedMotion ? [['leave', 450]] : [['door', 380], ['enter', 1000], ['leave', 1450]];
    const timers = timings.map(([next, at]) => window.setTimeout(() => (next === 'leave' ? finish() : setPhase(next)), at));
    const skip = () => finish();
    window.addEventListener('keydown', skip);
    return () => {
      timers.forEach(window.clearTimeout);
      window.removeEventListener('keydown', skip);
    };
  }, [visible, reducedMotion, finish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="welcome"
          className="fixed inset-0 z-[100] grid place-items-center bg-app"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: reducedMotion ? 0.15 : 0.35 } }}
          onClick={finish}
        >
          <motion.div
            className="flex flex-col items-center gap-8"
            animate={phase === 'enter' && !reducedMotion ? { scale: 9, opacity: 0 } : { scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: [0.65, 0, 0.35, 1] }}
            style={{ transformOrigin: '50% 40%' }}
          >
            <DoorMark phase={reducedMotion ? 'door' : phase} reducedMotion={reducedMotion} />
            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }}
              animate={{ opacity: phase === 'enter' ? 0 : 1, y: 0 }}
              transition={{ duration: 0.4, delay: reducedMotion ? 0 : 0.25, ease: EASE }}
            >
              <p className="type-serif text-title text-headline">{BRAND.product}</p>
              <p className="type-eyebrow mt-2 text-ink-muted">{BRAND.lockup}</p>
            </motion.div>
          </motion.div>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              finish();
            }}
            className="type-eyebrow absolute right-6 bottom-6 rounded-sm px-3 py-2 text-ink-muted transition-colors hover:text-ink"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The logo mark with a live door leaf: closed at first, then swung open on its hinge. */
function DoorMark({ phase, reducedMotion }) {
  const open = phase !== 'frame';
  return (
    <motion.div
      className="relative w-[min(38vmin,240px)]"
      style={{ aspectRatio: `${MARK_W} / ${MARK_H}`, perspective: 900 }}
      initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: EASE }}
    >
      <svg viewBox={DOOR_MARK.viewBox} className="absolute inset-0 h-full w-full" aria-hidden>
        <path d={DOOR_MARK.frame} className="fill-brand-frame" />
        <path d={DOOR_MARK.threshold} className="fill-brand-frame" />
      </svg>
      <motion.div
        aria-hidden
        className="absolute bg-brand"
        style={{ ...DOOR_BOX, transformOrigin: '100% 50%' }}
        initial={false}
        animate={{ rotateY: open ? -64 : 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.62, ease: EASE }}
      />
    </motion.div>
  );
}
