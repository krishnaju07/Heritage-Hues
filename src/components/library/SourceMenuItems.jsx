import { useMemo } from 'react';
import { Frame, PaintBucket, Plus } from 'lucide-react';
import { getBorderMeta, getGarment, getRegionMeta } from '@/assets/garments';
import { MenuItem } from '@/components/common';
import { useEditorStore, useProjectStore } from '@/stores';
import { resolveTargets } from './libraryTargets.js';

/**
 * Where "Fill" and "Use in border" would go right now: the selected region or
 * border, else the garment's main body / first border (what the actions pick).
 */
export function useSourceTargets() {
  const project = useProjectStore((s) => s.project);
  const selection = useEditorStore((s) => s.selection);
  const view = useEditorStore((s) => (s.view === 'back' ? 'back' : 'front'));
  const garmentId = project?.garmentId;
  const { regionId, slotId } = resolveTargets({
    project,
    garment: getGarment(garmentId),
    selection,
    view,
  });
  const selectionType = selection?.type ?? 'none';
  const regionLabel = regionId ? (getRegionMeta(garmentId, regionId)?.label ?? 'region') : null;
  const borderLabel = slotId ? (getBorderMeta(garmentId, slotId)?.label ?? 'border') : null;
  // Stable while the labels hold, so memoised tiles skip re-rendering.
  return useMemo(
    () => ({ selectionType, regionLabel, borderLabel }),
    [selectionType, regionLabel, borderLabel],
  );
}

/** Screen-reader hint for what pressing a motif tile does with the current selection. */
export function sourceActionHint({ selectionType, regionLabel, borderLabel }) {
  if (selectionType === 'region' && regionLabel)
    return `Press to print it on the ${regionLabel.toLowerCase()}.`;
  if (selectionType === 'border' && borderLabel)
    return `Press to use it in the ${borderLabel.toLowerCase()}.`;
  return 'Press to add it to the garment, or drag it into place.';
}

/**
 * Context-menu items for anything that is a Source (library motif, upload,
 * saved motif): add to garment, fill a region, use in a border.
 *
 * @param {object} props
 * @param {object} props.source
 * @param {object|null} [props.colors]
 * @param {string} props.name
 * @param {ReturnType<typeof import('./useLibraryActions.js').useLibraryActions>} props.actions
 * @param {ReturnType<typeof useSourceTargets>} props.targets
 * @param {() => void} [props.onUsed]
 */
export function SourceMenuItems({ source, colors = null, name, actions, targets, onUsed }) {
  const run = (fn) => () => {
    if (fn(source, { colors, name })) onUsed?.();
  };
  return (
    <>
      <MenuItem icon={Plus} onSelect={run(actions.addToGarment)}>
        Add to garment
      </MenuItem>
      <MenuItem
        icon={PaintBucket}
        disabled={!targets.regionLabel}
        description={
          targets.regionLabel
            ? `As a repeat on the ${targets.regionLabel.toLowerCase()}`
            : undefined
        }
        onSelect={run(actions.fillRegion)}
      >
        {targets.selectionType === 'region' ? 'Fill selected region' : 'Fill the main body'}
      </MenuItem>
      <MenuItem
        icon={Frame}
        disabled={!targets.borderLabel}
        description={
          targets.borderLabel
            ? `Along the ${targets.borderLabel.toLowerCase()}`
            : 'No border on this side'
        }
        onSelect={run(actions.decorateBorder)}
      >
        {targets.selectionType === 'border' ? 'Use in selected border' : 'Use in a border'}
      </MenuItem>
    </>
  );
}
