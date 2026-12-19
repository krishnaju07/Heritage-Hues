import { useId, useMemo, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { FRAMES } from '@/assets/garments';
import { KEEPSAKE_FORMAT_GROUPS, getKeepsakeFormat } from '@/assets/keepsakes';
import { SAMPLE_COLLECTION, getSampleLook } from '@/assets/lookbook';
import { getPrintPreset } from '@/assets/prints';
import { Button } from '@/components/common';
import { buildFrameChoices, groupFrameChoices } from '../lib/frameChoices.js';
import { describeDressing, hintSwatch } from '../lib/dressing.js';
import { useMountFocus } from '../useMountFocus.js';
import { FrameTile } from './FrameTile.jsx';

const ARCHIVE = SAMPLE_COLLECTION.archive;

/**
 * Step 3 of the visitor flow (docs/EXPERIENCE.md §0, §1.3): the seven keepsake frames, grouped
 * "To print" and "For screens", each a link into the frame studio. A look or print chosen in
 * the lookbook (?look=, ?print=) fills every outline and travels on to the studio.
 *
 * @param {object} props
 * @param {string|null} props.lookNumber  validated look number ('04')
 * @param {string|null} props.printId     validated print preset id
 * @param {() => void} props.onKeepLooking
 * @param {boolean} props.autoFocus
 */
export function FrameChooser({ lookNumber, printId, onKeepLooking, autoFocus }) {
  const headingId = useId();
  const headingRef = useRef(null);
  useMountFocus(headingRef, autoFocus);

  const choices = useMemo(
    () => buildFrameChoices({ frames: FRAMES, getFormat: getKeepsakeFormat, lookNumber, printId }),
    [lookNumber, printId],
  );
  const groups = groupFrameChoices(choices, KEEPSAKE_FORMAT_GROUPS);
  const dressing = describeDressing(
    { lookNumber, printId },
    { archive: ARCHIVE, getLook: getSampleLook, getPreset: getPrintPreset },
  );

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-h-dvh flex-col justify-center px-5 pb-16 pt-28 sm:px-10 sm:pt-32 lg:px-[8vw]"
    >
      <div className="max-w-6xl">
        <p className="type-eyebrow text-accent-text">Make a keepsake</p>
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="type-serif mt-4 text-title text-headline outline-none"
        >
          Choose a frame
        </h2>
        <p className="mt-4 max-w-[58ch] text-lede text-ink-muted">
          Pick a shape. Next you dress it in patterns, motifs, borders and colours, then keep it as
          a file at its exact size.
        </p>
        {dressing ? <p className="mt-3 max-w-[58ch] text-body text-ink">{dressing.line}</p> : null}

        <div className="mt-12 flex flex-col gap-12 xl:flex-row">
          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`${headingId}-${group.id}`}>
              <h3 id={`${headingId}-${group.id}`} className="type-eyebrow text-ink-subtle">
                {group.label}
              </h3>
              <ul className="mt-5 grid grid-cols-3 gap-x-4 gap-y-9 sm:gap-x-5 md:grid-cols-5 xl:flex xl:gap-6">
                {group.choices.map((choice) => (
                  <li key={choice.id} className="xl:w-32 2xl:w-36">
                    <FrameTile
                      choice={choice}
                      swatch={dressing?.swatch ?? hintSwatch(ARCHIVE, choices.indexOf(choice))}
                      filled={Boolean(dressing)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-14 border-t border-line pt-5">
          <Button variant="ghost" icon={ArrowLeft} onClick={onKeepLooking} className="-ml-4">
            Keep looking
          </Button>
        </div>
      </div>
    </section>
  );
}
