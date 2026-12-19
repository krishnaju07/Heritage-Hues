import { GARMENTS } from '@/assets/garments';
import { useProjectStore } from '@/stores';
import { GarmentPreview } from '@/components/preview';
import { LibraryTile } from './LibraryTile.jsx';

/** One garment as an illustrated flat (front view). */
export function GarmentTile({ garment, selected, onSwitch }) {
  return (
    <LibraryTile
      name={garment.name}
      detail={garment.category}
      description={garment.description}
      preview={
        <GarmentPreview
          garmentId={garment.id}
          alt=""
          className="absolute inset-0 size-full p-[10%]"
        />
      }
      shape="portrait"
      selected={selected}
      actionHint={selected ? 'The garment you are designing.' : 'Press to switch to this garment.'}
      onActivate={() => onSwitch(garment)}
    />
  );
}

/**
 * Garment picker: every silhouette as an illustrated flat. Switching keeps the
 * styling of shared parts and asks first when customised parts would reset.
 *
 * @param {{ actions: ReturnType<typeof import('./useLibraryActions.js').useLibraryActions> }} props
 */
export function GarmentsView({ actions }) {
  const garmentId = useProjectStore((s) => s.project?.garmentId);
  return (
    <ul className="grid grid-cols-2 gap-2 px-3 pb-4 @sm:grid-cols-3" aria-label="Garments">
      {GARMENTS.map((garment) => (
        <li key={garment.id}>
          <GarmentTile
            garment={garment}
            selected={garment.id === garmentId}
            onSwitch={(next) => {
              if (next.id !== garmentId) actions.switchGarment(next);
            }}
          />
        </li>
      ))}
    </ul>
  );
}
