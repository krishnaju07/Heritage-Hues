import { TEXTURES } from '@/assets/textures';
import { LIMITS } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { ChoiceGrid } from '../controls/ChoiceGrid.jsx';
import { LimitSlider } from '../controls/LimitSlider.jsx';

const OPTIONS = TEXTURES.map((t) => ({ value: t.id, label: t.name, hint: t.description }));

/**
 * Fabric texture (silk, khadi, velvet …) and how strongly its weave shows.
 * @param {{ fabric: { textureId: string, intensity: number }, actions: object, gesture: object }} props
 */
export function FabricSection({ fabric, actions, gesture }) {
  const texture = TEXTURES.find((t) => t.id === fabric.textureId);
  return (
    <InspectorSection id="garment-fabric" title="Fabric" summary={texture?.name}>
      <ChoiceGrid
        legend="Texture"
        options={OPTIONS}
        value={fabric.textureId}
        onChange={(textureId) => actions.updateFabric({ textureId })}
      />
      {texture?.description ? <p className="-mt-1 text-label text-ink-subtle">{texture.description}</p> : null}
      <LimitSlider
        label="Weave intensity"
        limit={LIMITS.textureIntensity}
        scale="percent"
        value={fabric.intensity}
        gesture={gesture}
        onChange={(intensity) => actions.updateFabric({ intensity }, 'fabric-intensity')}
      />
    </InspectorSection>
  );
}
