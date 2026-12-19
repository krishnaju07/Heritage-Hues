import { useMemo } from 'react';
import { PRINT_PRESETS } from '@/assets/prints';
import { InspectorSection } from '../InspectorSection.jsx';
import { PresetTile } from '../controls/PresetTile.jsx';
import { useRovingGrid } from '../hooks/useRovingGrid.js';

const FAMILY_LABEL = { ajrakh: 'Ajrakh', kalamkari: 'Kalamkari', floral: 'Floral', paisley: 'Paisley', geometric: 'Geometric', classic: 'Classic' };
const titleCase = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** Print Archive first (in archive order), then the other presets grouped by family. */
function groupPresets(presets) {
  const archive = presets.filter((p) => p.archiveNumber).sort((a, b) => a.archiveNumber.localeCompare(b.archiveNumber));
  const groups = [{ id: 'archive', label: 'The Print Archive', presets: archive }];
  for (const preset of presets.filter((p) => !p.archiveNumber)) {
    const id = preset.family ?? 'other';
    let group = groups.find((g) => g.id === id);
    if (!group) {
      group = { id, label: FAMILY_LABEL[id] ?? titleCase(id), presets: [] };
      groups.push(group);
    }
    group.presets.push(preset);
  }
  return groups.filter((g) => g.presets.length > 0);
}

function PresetGroup({ group, onApply }) {
  const { getCellProps } = useRovingGrid(group.presets.length, 3);
  return (
    <div className="grid gap-2">
      <h4 className="type-eyebrow text-ink-subtle">{group.label}</h4>
      <div data-roving-grid role="group" aria-label={group.label} className="grid grid-cols-3 gap-x-2 gap-y-2.5">
        {group.presets.map((preset, index) => (
          <PresetTile key={preset.id} preset={preset} onApply={onApply} {...getCellProps(index)} />
        ))}
      </div>
    </div>
  );
}

/**
 * Grid of print presets (Print Archive 01–10 and the rest). Applying replaces
 * the region's base colour and print layers in one undoable step.
 * @param {{ regionLabel: string, onApply: (preset: object) => void }} props
 */
export function PrintPresetsSection({ regionLabel, onApply }) {
  const groups = useMemo(() => groupPresets(PRINT_PRESETS), []);
  return (
    <InspectorSection id="region-presets" title="Print presets" summary={`${PRINT_PRESETS.length} designs`}>
      <p className="text-label text-ink-muted">Replaces the colour and prints of {regionLabel.toLowerCase()}. You can undo it.</p>
      {groups.map((group) => (
        <PresetGroup key={group.id} group={group} onApply={onApply} />
      ))}
    </InspectorSection>
  );
}
