import { BorderPresetTile } from './BordersView.jsx';
import { GarmentTile } from './GarmentsView.jsx';
import { MotifTile } from './MotifTile.jsx';
import { PrintPresetTile } from './PrintsView.jsx';
import { SourceTile } from './SourceTile.jsx';
import { TextureTile } from './TexturesView.jsx';
import { assetThumbSrc } from './thumbRenderers.js';
import { SavedTile } from './UploadsView.jsx';

/**
 * Any library index entry as its tile (search results, recently used).
 *
 * @param {object} props
 * @param {import('./librarySearch.js').LibraryEntry} props.entry
 * @param {object} props.context  shared panel state: { actions (recent-tracking), targets, previewColors,
 *   onUsed, assets, garmentId, textureId, swatchBase, borderPresetId }
 */
export function LibraryEntryTile({ entry, context }) {
  const {
    actions,
    targets,
    previewColors,
    onUsed,
    assets,
    garmentId,
    textureId,
    swatchBase,
    borderPresetId,
  } = context;
  const item = entry.item;
  switch (entry.type) {
    case 'motif':
      return (
        <MotifTile
          motif={item}
          colors={previewColors}
          actions={actions}
          targets={targets}
          onUsed={onUsed}
        />
      );
    case 'asset':
      return (
        <SourceTile
          item={item}
          source={{ kind: 'asset', assetId: item.id }}
          colors={null}
          src={assetThumbSrc(item)}
          detail="Upload"
          actions={actions}
          targets={targets}
          onUsed={() => onUsed({ type: 'asset', id: item.id })}
        />
      );
    case 'saved':
      return (
        <SavedTile
          saved={item}
          assets={assets}
          actions={actions}
          targets={targets}
          onUsed={() => onUsed({ type: 'saved', id: item.id })}
        />
      );
    case 'print':
      return <PrintPresetTile preset={item} actions={actions} targetLabel={targets.regionLabel} />;
    case 'border':
      return (
        <BorderPresetTile
          preset={item}
          selected={item.id === borderPresetId}
          actions={actions}
          targetLabel={targets.borderLabel}
        />
      );
    case 'texture':
      return (
        <TextureTile
          texture={item}
          base={swatchBase}
          selected={item.id === textureId}
          onPick={actions.setTexture}
        />
      );
    case 'garment':
      return (
        <GarmentTile
          garment={item}
          selected={item.id === garmentId}
          onSwitch={(g) => {
            if (g.id !== garmentId) actions.switchGarment(g);
          }}
        />
      );
    default:
      return null;
  }
}

/** Grid layout per entry type: wide bands get full rows, garments and swatches two columns. */
export function entryColumns(type) {
  if (type === 'border') return 'grid-cols-1 @sm:grid-cols-2';
  if (type === 'print' || type === 'texture' || type === 'garment')
    return 'grid-cols-2 @sm:grid-cols-3';
  return 'grid-cols-3 @sm:grid-cols-4';
}
