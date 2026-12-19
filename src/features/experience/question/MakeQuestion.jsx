import { useId, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/common';
import { useMountFocus } from '../useMountFocus.js';

/**
 * Step 2 of the visitor flow (docs/EXPERIENCE.md §1.2): one calm, full-screen question.
 * Focus lands on the question itself, so a screen reader reads it first and Tab reaches the
 * answer; Escape (handled by the page) is the same as "Keep looking".
 *
 * @param {object} props
 * @param {() => void} props.onYes
 * @param {() => void} props.onKeepLooking
 * @param {boolean} props.autoFocus
 */
export function MakeQuestion({ onYes, onKeepLooking, autoFocus }) {
  const headingId = useId();
  const headingRef = useRef(null);
  useMountFocus(headingRef, autoFocus);

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-h-dvh items-center px-6 pb-16 pt-28 sm:px-12 lg:pl-[14vw]"
    >
      <div className="max-w-5xl">
        <p className="type-eyebrow text-accent-text">Your turn</p>
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="type-serif mt-5 text-balance text-display text-headline outline-none"
        >
          Want to make something <br className="hidden sm:block" />
          <em>of your own?</em>
        </h2>
        <p className="mt-6 max-w-[60ch] text-pretty text-lede text-ink-muted">
          Choose a keepsake, then dress it in Ajrakh and Kalamkari patterns.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Button variant="primary" size="lg" iconRight={ArrowRight} onClick={onYes}>
            Yes, let’s make one
          </Button>
          <Button variant="ghost" size="lg" onClick={onKeepLooking}>
            Keep looking
          </Button>
        </div>
      </div>
    </section>
  );
}
