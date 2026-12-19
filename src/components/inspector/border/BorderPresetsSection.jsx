import { memo, useMemo } from 'react';
import { BORDER_PRESETS } from '@/assets/borders';
import { cn } from '@/utils';
import { InspectorSection } from '../InspectorSection.jsx';
import { useBorderPreview } from '../hooks/usePresetPreview.js';

const FAMILIES = [
  { id: 'ajrakh', label: 'Ajrakh geometry' },
  { id: 'kalamkari', label: 'Kalamkari botanicals' },
  { id: 'classic', label: 'Classic finishes' },
];

const PresetStrip = memo(function PresetStrip({ preset, applied, onApply }) {
  const url = useBorderPreview(preset.id, preset.style);
  return (
    <li>
      <button
        type="button"
        onClick={() => onApply(preset)}
        aria-pressed={applied}
        className={cn(
          'group grid w-full gap-1.5 rounded-sm border p-1.5 text-left transition-colors duration-150',
          applied ? 'border-primary bg-primary-soft' : 'border-transparent hover:border-line-strong hover:bg-sunken',
        )}
      >
        <span className="block h-9 overflow-hidden rounded-xs border border-line bg-checker">
          {url ? (
            <img src={url} alt="" width={560} height={72} className="h-full w-full object-cover" draggable={false} />
          ) : (
            <span aria-hidden="true" className="block size-full animate-pulse bg-sunken" />
          )}
        </span>
        <span className="flex items-baseline justify-between gap-2 px-0.5">
          <span className="truncate text-label text-ink">{preset.name}</span>
          {applied ? <span className="type-eyebrow shrink-0 text-accent-text">Applied</span> : null}
        </span>
      </button>
    </li>
  );
});

/**
 * Border presets grouped as Ajrakh / Kalamkari / classic, each previewed as a
 * straight strip drawn by the border engine. Applying keeps the slot's
 * visibility and switches it on.
 * @param {{ presetId: string|null, onApply: (preset: object) => void }} props
 */
export function BorderPresetsSection({ presetId, onApply }) {
  const groups = useMemo(
    () =>
      FAMILIES.map((family) => ({ ...family, presets: BORDER_PRESETS.filter((p) => p.family === family.id) })).filter(
        (g) => g.presets.length > 0,
      ),
    [],
  );
  return (
    <InspectorSection id="border-presets" title="Border presets" summary={`${BORDER_PRESETS.length} designs`}>
      {groups.map((group) => (
        <div key={group.id} className="grid gap-1.5">
          <h4 className="type-eyebrow text-ink-subtle">{group.label}</h4>
          <ul className="-mx-1.5 grid grid-cols-1 gap-0.5">
            {group.presets.map((preset) => (
              <PresetStrip key={preset.id} preset={preset} applied={preset.id === presetId} onApply={onApply} />
            ))}
          </ul>
        </div>
      ))}
    </InspectorSection>
  );
}
