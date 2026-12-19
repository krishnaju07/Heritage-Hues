import { useMemo } from 'react';
import { motifsByCategory } from '@/assets/motifs';
import { MotifTile } from './MotifTile.jsx';

/**
 * Grid of one motif category. Tiles share the actions and current targets so
 * a selection change re-labels them without each tile subscribing to stores.
 *
 * @param {object} props
 * @param {string} props.category          MOTIF_CATEGORIES id
 * @param {object|null} props.previewColors recolour preview, or null for original colours
 * @param {ReturnType<typeof import('./useLibraryActions.js').useLibraryActions>} props.actions
 * @param {ReturnType<typeof import('./SourceMenuItems.jsx').useSourceTargets>} props.targets
 * @param {(ref: object) => void} props.onUsed
 */
export function MotifsView({ category, previewColors, actions, targets, onUsed }) {
  const motifs = useMemo(() => motifsByCategory(category), [category]);
  if (motifs.length === 0) {
    return <p className="px-4 py-6 text-body text-ink-muted">No motifs in this family yet.</p>;
  }
  return (
    <ul className="grid grid-cols-3 gap-1.5 px-3 pb-4 @sm:grid-cols-4" aria-label="Motifs">
      {motifs.map((motif) => (
        <li key={motif.id}>
          <MotifTile
            motif={motif}
            colors={previewColors}
            actions={actions}
            targets={targets}
            onUsed={onUsed}
          />
        </li>
      ))}
    </ul>
  );
}
