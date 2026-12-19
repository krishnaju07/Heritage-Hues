import { useMemo } from 'react';
import { BORDER_PRESETS } from '@/assets/borders';
import { useEditorStore, useProjectStore } from '@/stores';
import { LibraryTile } from './LibraryTile.jsx';
import { renderBorderThumb } from './thumbRenderers.js';
import { useLazyThumb } from './useLazyThumb.js';

const FAMILIES = [
  { id: 'ajrakh', label: 'Ajrakh geometry' },
  { id: 'kalamkari', label: 'Kalamkari botanicals' },
  { id: 'classic', label: 'Classic finishes' },
];

/** One border preset as a straight band preview. */
export function BorderPresetTile({ preset, selected, actions, targetLabel }) {
  const { ref, src } = useLazyThumb(`border:${preset.id}`, () =>
    renderBorderThumb(preset.style, actions.resolvers),
  );
  return (
    <LibraryTile
      name={preset.name}
      description={preset.description}
      src={src}
      preview={
        src ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="absolute inset-0 size-full object-cover"
          />
        ) : undefined
      }
      thumbRef={ref}
      shape="wide"
      selected={selected}
      actionHint={
        targetLabel
          ? `Press to apply to the ${targetLabel.toLowerCase()}.`
          : 'Press to apply to a border.'
      }
      onActivate={() => actions.applyBorderPreset(preset)}
    />
  );
}

/**
 * Border presets by family. Pressing one styles the selected border band (or
 * the garment's first band when none is selected).
 * @param {object} props
 * @param {ReturnType<typeof import('./useLibraryActions.js').useLibraryActions>} props.actions
 * @param {ReturnType<typeof import('./SourceMenuItems.jsx').useSourceTargets>} props.targets
 */
export function BordersView({ actions, targets }) {
  const selectedSlot = useEditorStore((s) =>
    s.selection?.type === 'border' ? s.selection.id : null,
  );
  const selectedPresetId = useProjectStore((s) =>
    selectedSlot ? (s.project?.borders?.[selectedSlot]?.presetId ?? null) : null,
  );
  const groups = useMemo(
    () =>
      FAMILIES.map((family) => ({
        ...family,
        presets: BORDER_PRESETS.filter((p) => p.family === family.id),
      })).filter((g) => g.presets.length > 0),
    [],
  );

  return (
    <div className="space-y-5 px-3 pb-4">
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`border-family-${group.id}`}>
          <h3 id={`border-family-${group.id}`} className="type-eyebrow px-1 pb-2 text-ink-subtle">
            {group.label}
          </h3>
          <ul className="grid gap-1.5">
            {group.presets.map((preset) => (
              <li key={preset.id}>
                <BorderPresetTile
                  preset={preset}
                  selected={preset.id === selectedPresetId}
                  actions={actions}
                  targetLabel={targets.borderLabel}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
