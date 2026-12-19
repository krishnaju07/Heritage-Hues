import { memo } from 'react';
import { SourceTile } from './SourceTile.jsx';
import { motifThumbKey, renderMotifThumb } from './thumbRenderers.js';
import { useLazyThumb } from './useLazyThumb.js';

/**
 * A built-in motif as a library tile: lazy SVG preview (optionally recoloured),
 * drag onto the canvas, press to use, right-click (or the "more" button) for
 * every placement.
 *
 * @param {object} props
 * @param {object} props.motif              MotifDef (§6)
 * @param {object|null} props.colors        recolour preview (null = the motif's own colours)
 * @param {ReturnType<typeof import('./useLibraryActions.js').useLibraryActions>} props.actions
 * @param {ReturnType<typeof import('./SourceMenuItems.jsx').useSourceTargets>} props.targets
 * @param {(ref: { type: 'motif', id: string }) => void} props.onUsed
 */
export const MotifTile = memo(function MotifTile({ motif, colors, actions, targets, onUsed }) {
  const { ref, src } = useLazyThumb(motifThumbKey(motif, colors), () =>
    renderMotifThumb(motif, colors),
  );
  return (
    <SourceTile
      item={motif}
      source={{ kind: 'motif', motifId: motif.id }}
      colors={colors}
      src={src}
      thumbRef={ref}
      description={motif.origin}
      actions={actions}
      targets={targets}
      onUsed={() => onUsed({ type: 'motif', id: motif.id })}
    />
  );
});
