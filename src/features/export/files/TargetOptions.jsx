import { LIMITS, MOTIF_CATEGORIES } from '@/constants';
import { Select, Slider, Switch } from '@/components/common';
import { ChoiceField } from '../components/ChoiceField.jsx';
import { BORDER_LENGTH, MOTIF_PIXELS, TARGET_VIEWS } from '../lib/designRequests.js';

const VIEW_LABELS = { front: 'Front', back: 'Back', both: 'Both' };

function ViewField({ target, value, onChange, disabled }) {
  return (
    <ChoiceField
      label="View"
      value={value}
      options={TARGET_VIEWS[target].map((id) => ({ value: id, label: VIEW_LABELS[id] }))}
      description={value === 'both' ? 'Front and back side by side.' : undefined}
      onChange={(viewId) => onChange({ viewId })}
      disabled={disabled}
    />
  );
}

function TransparentField({ checked, description, onChange, disabled }) {
  return (
    <Switch
      label="Transparent background"
      description={description}
      checked={checked}
      onCheckedChange={(transparent) => onChange({ transparent })}
      disabled={disabled}
    />
  );
}

function PatternTileFields({ options, context, onChange, disabled }) {
  const region = context.regions.find((entry) => entry.id === options.regionId);
  return (
    <>
      <Select
        label="Region"
        value={options.regionId}
        options={context.regions.map((entry) => ({ value: entry.id, label: entry.label }))}
        onChange={(regionId) => onChange({ regionId, layerIndex: 0 })}
        disabled={disabled}
      />
      {region && region.layers.length > 1 && (
        <Select
          label="Print layer"
          value={String(options.layerIndex)}
          options={region.layers.map((layer) => ({ value: String(layer.index), label: layer.visible ? layer.label : `${layer.label} (hidden)` }))}
          onChange={(value) => onChange({ layerIndex: Number(value) })}
          disabled={disabled}
        />
      )}
      <Slider
        label="Tile size"
        value={options.tilePixels}
        min={LIMITS.tilePixels.min}
        max={LIMITS.tilePixels.max}
        step={LIMITS.tilePixels.step}
        unit="px"
        onChange={(tilePixels) => onChange({ tilePixels })}
        disabled={disabled}
      />
      <TransparentField
        checked={options.transparent}
        description="Leave out the region's base colour, keeping only the motifs."
        onChange={onChange}
        disabled={disabled}
      />
    </>
  );
}

function BorderFields({ options, context, onChange, disabled }) {
  return (
    <>
      <Select
        label="Border"
        value={options.slotId}
        options={context.slots.map((slot) => ({ value: slot.id, label: slot.label }))}
        onChange={(slotId) => onChange({ slotId })}
        disabled={disabled}
      />
      <Slider
        label="Strip length"
        value={options.borderLength}
        min={BORDER_LENGTH.min}
        max={BORDER_LENGTH.max}
        step={BORDER_LENGTH.step}
        description="In garment units: the garment is 1200 wide."
        onChange={(borderLength) => onChange({ borderLength })}
        disabled={disabled}
      />
      <TransparentField
        checked={options.transparent}
        description="Leave out the band's ground colour."
        onChange={onChange}
        disabled={disabled}
      />
    </>
  );
}

function MotifFields({ options, context, onChange, disabled }) {
  const kind = options.motif?.kind ?? 'library';
  const hasPlaced = context.placedMotifs.length > 0;
  const libraryOptions = MOTIF_CATEGORIES.map((category) => ({
    label: category.label,
    options: context.libraryMotifs.filter((motif) => motif.category === category.id).map((motif) => ({ value: motif.id, label: motif.name })),
  })).filter((group) => group.options.length > 0);
  return (
    <>
      {hasPlaced && (
        <ChoiceField
          label="Motif from"
          value={kind}
          options={[
            { value: 'placed', label: 'This design' },
            { value: 'library', label: 'Library' },
          ]}
          onChange={(next) =>
            onChange({
              motif: next === 'placed' ? { kind: 'placed', instanceId: context.placedMotifs[0].id } : { kind: 'library', motifId: context.libraryMotifs[0]?.id },
            })
          }
          disabled={disabled}
        />
      )}
      {kind === 'placed' ? (
        <Select
          label="Placed motif"
          value={options.motif.instanceId}
          options={context.placedMotifs.map((motif) => ({ value: motif.id, label: motif.label }))}
          onChange={(instanceId) => onChange({ motif: { kind: 'placed', instanceId } })}
          disabled={disabled}
        />
      ) : (
        <Select
          label="Library motif"
          value={options.motif?.motifId}
          options={libraryOptions}
          onChange={(motifId) => onChange({ motif: { kind: 'library', motifId } })}
          disabled={disabled}
        />
      )}
      {kind === 'library' && (
      <Slider
        label="Size"
        value={options.motifPixels}
        min={MOTIF_PIXELS.min}
        max={MOTIF_PIXELS.max}
        step={MOTIF_PIXELS.step}
        unit="px"
        description="Length of the motif's longer side."
        onChange={(motifPixels) => onChange({ motifPixels })}
        disabled={disabled}
      />
      )}
    </>
  );
}

function PresentationSummary({ context }) {
  const { collection } = context;
  return (
    <p className="max-w-prose text-body text-ink-muted">
      {collection ? (
        <>
          Editorial sheets for <span className="font-medium text-ink">{collection.name}</span>: a cover and one sheet for each of its{' '}
          {collection.lookCount} {collection.lookCount === 1 ? 'look' : 'looks'}, with look numbers, FABRIC and DETAILS notes, the
          season and front and back views. They download together as one ZIP.
        </>
      ) : (
        <>
          This design is not filed in a collection, so you will get its own look sheet. Add it to a collection to present every look
          together.
        </>
      )}
    </p>
  );
}

/**
 * The options that belong to the chosen design-file target (view, region, layer, tile size,
 * border, strip length, motif, transparency). Resolution and file name live in the Output
 * section, shared by every target.
 * @param {{ options: object, context: object, onChange: (patch: object) => void, disabled?: boolean }} props
 */
export function TargetOptions({ options, context, onChange, disabled = false }) {
  const shared = { options, context, onChange, disabled };
  switch (options.target) {
    case 'canvas':
      return (
        <div className="grid gap-4">
          <ViewField target="canvas" value={options.viewId} onChange={onChange} disabled={disabled} />
          <TransparentField checked={options.transparent} description="Leave out the stage colour behind the garment." onChange={onChange} disabled={disabled} />
        </div>
      );
    case 'garment':
      return (
        <div className="grid gap-4">
          <ViewField target="garment" value={options.viewId} onChange={onChange} disabled={disabled} />
          <p className="text-label text-ink-subtle">Transparent, and trimmed to the garment's outline.</p>
        </div>
      );
    case 'pattern-tile':
      return <div className="grid gap-4"><PatternTileFields {...shared} /></div>;
    case 'border':
      return <div className="grid gap-4"><BorderFields {...shared} /></div>;
    case 'motif':
      return <div className="grid gap-4"><MotifFields {...shared} /></div>;
    case 'presentation':
      return <PresentationSummary context={context} />;
    default:
      return null;
  }
}
