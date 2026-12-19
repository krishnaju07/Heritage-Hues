import { useMemo } from 'react';
import { Paintbrush } from 'lucide-react';
import { FABRIC_SWATCHES, PALETTES } from '@/assets/palettes.js';
import { Button } from '@/components/common';
import { cn } from '@/utils';
import { InspectorSection } from '../InspectorSection.jsx';
import { PaletteEditor } from './PaletteEditor.jsx';

function StoryButton({ story, active, onApply }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onApply(story)}
        aria-pressed={active}
        title={story.description}
        className={cn(
          'grid w-full gap-1.5 rounded-sm border px-2 py-2 text-left transition-colors duration-150',
          active ? 'border-primary bg-primary-soft' : 'border-transparent hover:border-line-strong hover:bg-sunken',
        )}
      >
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-label text-ink">{story.name}</span>
          {story.source ? (
            <span className="type-eyebrow shrink-0 text-accent-text">Look {story.source.replace('look-', '')}</span>
          ) : null}
        </span>
        <span aria-hidden="true" className="flex h-3 overflow-hidden rounded-xs">
          {story.colors.map((color) => (
            <span key={color} className="flex-1" style={{ background: color }} />
          ))}
        </span>
      </button>
    </li>
  );
}

/**
 * Colour story: the project's own swatches (offered in every colour field)
 * and the lookbook / dye stories. Applying a story recolours the garment:
 * the lead colour dyes the body, trims take the strongest contrast, and print
 * colours are chosen to stay legible on their cloth. One undo step.
 * @param {{ palette: string[], actions: object }} props
 */
export function ColorStorySection({ palette, actions }) {
  const lowered = useMemo(() => palette.map((c) => c.toLowerCase()), [palette]);
  const suggestions = useMemo(() => FABRIC_SWATCHES.filter((c) => !lowered.includes(c.toLowerCase())), [lowered]);
  const activeId = PALETTES.find(
    (story) => story.colors.length === lowered.length && story.colors.every((c, i) => c.toLowerCase() === lowered[i]),
  )?.id;

  return (
    <InspectorSection id="garment-story" title="Colour story" summary={`${palette.length} swatches`}>
      <PaletteEditor palette={palette} suggestions={suggestions} actions={actions} />
      <Button
        variant="secondary"
        size="sm"
        icon={Paintbrush}
        disabled={palette.length < 2}
        onClick={() => actions.applyColorStory(palette, 'your colour story')}
      >
        Recolour garment with these
      </Button>
      <div className="grid gap-1.5 border-t border-line pt-3">
        <h4 className="type-eyebrow text-ink-subtle">Stories from the collection</h4>
        <ul className="-mx-2 grid gap-0.5">
          {PALETTES.map((story) => (
            <StoryButton
              key={story.id}
              story={story}
              active={story.id === activeId}
              onApply={(s) => actions.applyColorStory(s.colors, s.name)}
            />
          ))}
        </ul>
      </div>
    </InspectorSection>
  );
}
