import { ColorField, Switch } from '@/components/common';
import { LIMITS } from '@/constants';
import { InspectorSection } from '../InspectorSection.jsx';
import { LimitSlider } from '../controls/LimitSlider.jsx';
import { formatValue } from '../lib/units.js';

/**
 * Base cloth of a region: visibility, dye colour and opacity (sheer pieces).
 * @param {{ regionId: string, region: object, swatches: string[], actions: object, gesture: object }} props
 */
export function RegionClothSection({ regionId, region, swatches, actions, gesture }) {
  return (
    <InspectorSection id="region-cloth" title="Cloth" summary={formatValue(region.opacity, 'percent')}>
      <Switch
        label="Show this piece"
        checked={region.visible}
        onCheckedChange={(visible) => actions.updateRegion(regionId, { visible })}
      />
      <ColorField
        label="Base colour"
        value={region.color}
        swatches={swatches}
        swatchesLabel="Colour story"
        onChange={(color) => actions.updateRegion(regionId, { color }, `region-color:${regionId}`)}
        onChangeStart={gesture.onChangeStart}
        onChangeEnd={gesture.onChangeEnd}
      />
      <LimitSlider
        label="Opacity"
        description="Lower it for sheer yokes and organza panels."
        limit={LIMITS.regionOpacity}
        scale="percent"
        value={region.opacity}
        gesture={gesture}
        onChange={(opacity) => actions.updateRegion(regionId, { opacity }, `region-opacity:${regionId}`)}
      />
    </InspectorSection>
  );
}
