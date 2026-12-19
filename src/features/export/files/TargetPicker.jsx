import { useId } from 'react';
import { EXPORT_TARGETS } from '@/constants';
import { Skeleton } from '@/components/common';
import { cn } from '@/utils';
import { ChoiceCard } from '../components/ChoiceCard.jsx';

/**
 * Presentation thumbnail: a miniature of the editorial sheet (serif title lines on the
 * left, the garment plate on the right), drawn from the design's own canvas thumbnail.
 */
function PresentationThumb({ garmentUrl }) {
  return (
    <span className="relative flex h-9 w-14 overflow-hidden rounded-xs bg-surface shadow-hairline">
      <span className="flex w-1/2 flex-col justify-center gap-1 pl-1.5">
        <span className="h-[3px] w-4/5 rounded-full bg-accent" />
        <span className="h-px w-full bg-line-strong" />
        <span className="h-px w-3/4 bg-line-strong" />
        <span className="h-px w-2/3 bg-line-strong" />
      </span>
      <span className="flex w-1/2 items-center justify-center bg-sunken">
        {garmentUrl ? <img src={garmentUrl} alt="" className="h-full w-auto object-contain" /> : <Skeleton className="h-6 w-4" />}
      </span>
    </span>
  );
}

function TargetThumb({ targetId, thumbnails }) {
  if (targetId === 'presentation') return <PresentationThumb garmentUrl={thumbnails.canvas} />;
  const url = thumbnails[targetId];
  const transparent = targetId === 'garment' || targetId === 'motif';
  return (
    <span className={cn('flex size-12 items-center justify-center overflow-hidden rounded-xs shadow-hairline', transparent ? 'bg-checker' : 'bg-sunken')}>
      {url ? (
        <img
          src={url}
          alt=""
          className={cn('max-h-full max-w-full', targetId === 'pattern-tile' ? 'size-full object-cover' : 'object-contain')}
        />
      ) : (
        <Skeleton className="size-full rounded-none" />
      )}
    </span>
  );
}

/**
 * What to export: one card per EXPORT_TARGETS entry with a thumbnail of this design's
 * output, its label and description. Targets that cannot be exported for this design
 * stay visible but disabled, with the reason in place of the description.
 * @param {object} props
 * @param {string} props.value
 * @param {(target: string) => void} props.onChange
 * @param {Record<string, { available: boolean, reason: string|null }>} props.availability
 * @param {Record<string, string|null>} props.thumbnails   object URL per target id
 * @param {string} props.labelledBy
 * @param {boolean} [props.disabled]
 */
export function TargetPicker({ value, onChange, availability, thumbnails, labelledBy, disabled = false }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid gap-2">
      {EXPORT_TARGETS.map((target) => {
        const state = availability[target.id];
        const nameId = `${name}-${target.id}-name`;
        const descriptionId = `${name}-${target.id}-description`;
        return (
          <ChoiceCard
            key={target.id}
            name={name}
            value={target.id}
            checked={target.id === value}
            onSelect={onChange}
            disabled={disabled || !state?.available}
            labelledBy={nameId}
            describedBy={descriptionId}
            className="items-center gap-3 p-2 pr-3"
          >
            <span className="flex w-14 shrink-0 justify-center">
              <TargetThumb targetId={target.id} thumbnails={thumbnails} />
            </span>
            <span className="min-w-0">
              <span id={nameId} className="block text-label font-medium text-ink">
                {target.label}
              </span>
              <span id={descriptionId} className="block text-micro text-ink-subtle">
                {state?.available ? target.description : state?.reason}
              </span>
            </span>
          </ChoiceCard>
        );
      })}
    </div>
  );
}
