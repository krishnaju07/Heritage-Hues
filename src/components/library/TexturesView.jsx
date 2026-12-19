import { getGarment } from '@/assets/garments';
import { TEXTURES } from '@/assets/textures';
import { useProjectStore } from '@/stores';
import { LibraryTile } from './LibraryTile.jsx';
import { defaultRegionId } from './libraryTargets.js';
import { renderTextureThumb } from './thumbRenderers.js';
import { useLazyThumb } from './useLazyThumb.js';

const NEUTRAL_BASE = '#d9cfc1';

/** Swatches are woven in the colour of the main body, so they read as this garment's cloth. */
export function useSwatchBase() {
  return useProjectStore((s) => {
    const project = s.project;
    const regionId = defaultRegionId(getGarment(project?.garmentId), 'front');
    return project?.regions?.[regionId]?.color ?? NEUTRAL_BASE;
  });
}

export function TextureTile({ texture, base, selected, onPick }) {
  const { ref, src } = useLazyThumb(`texture:${texture.id}:${base}`, () =>
    renderTextureThumb(texture, base),
  );
  return (
    <LibraryTile
      name={texture.name}
      description={texture.description}
      src={src}
      thumbRef={ref}
      selected={selected}
      actionHint={selected ? 'The current fabric.' : 'Press to weave the garment in this fabric.'}
      onActivate={() => onPick(texture)}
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
    />
  );
}

/**
 * Fabric textures (weave, slub, sheen). Picking one re-weaves the whole
 * garment; its strength is set in the inspector.
 * @param {{ actions: ReturnType<typeof import('./useLibraryActions.js').useLibraryActions> }} props
 */
export function TexturesView({ actions }) {
  const current = useProjectStore((s) => s.project?.fabric?.textureId);
  const base = useSwatchBase();
  return (
    <ul className="grid grid-cols-2 gap-2 px-3 pb-4 @sm:grid-cols-3" aria-label="Fabric textures">
      {TEXTURES.map((texture) => (
        <li key={texture.id}>
          <TextureTile
            texture={texture}
            base={base}
            selected={texture.id === current}
            onPick={actions.setTexture}
          />
        </li>
      ))}
    </ul>
  );
}
