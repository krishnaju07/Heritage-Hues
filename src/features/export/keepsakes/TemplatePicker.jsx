import { useId } from 'react';
import { Skeleton } from '@/components/common';
import { ChoiceCard } from '../components/ChoiceCard.jsx';
import { fitInBox } from '../lib/sizes.js';

const THUMB_BOX = 112;

/**
 * Keepsake design choice: each template drawn with the person's own design in the chosen
 * format, so they pick by sight. Thumbnails fill in as they finish rendering.
 * @param {object} props
 * @param {object[]} props.templates
 * @param {string|null} props.value
 * @param {(id: string) => void} props.onChange
 * @param {Record<string, string|null>} props.thumbnails   object URL per template id
 * @param {number} props.aspect                            format width / height
 * @param {string} props.labelledBy
 * @param {boolean} [props.disabled]
 */
export function TemplatePicker({ templates, value, onChange, thumbnails, aspect, labelledBy, disabled = false }) {
  const name = useId();
  const box = fitInBox(aspect * 100, 100, THUMB_BOX);
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid grid-cols-2 gap-2">
      {templates.map((template) => {
        const nameId = `${name}-${template.id}-name`;
        const descriptionId = `${name}-${template.id}-description`;
        const url = thumbnails[template.id];
        return (
          <ChoiceCard
            key={template.id}
            name={name}
            value={template.id}
            checked={template.id === value}
            onSelect={onChange}
            disabled={disabled}
            labelledBy={nameId}
            describedBy={descriptionId}
            className="flex-col gap-2 p-2"
          >
            <span className="flex h-[7.5rem] items-center justify-center rounded-sm bg-sunken">
              {url ? (
                <img src={url} alt="" width={box.width} height={box.height} className="rounded-xs object-contain shadow-hairline" style={{ width: box.width, height: box.height }} />
              ) : (
                <Skeleton className="rounded-xs" style={{ width: box.width, height: box.height }} />
              )}
            </span>
            <span className="px-0.5">
              <span id={nameId} className="block text-label font-medium text-ink">
                {template.name}
              </span>
              <span id={descriptionId} className="line-clamp-2 block text-micro text-ink-subtle">
                {template.description}
              </span>
            </span>
          </ChoiceCard>
        );
      })}
    </div>
  );
}
