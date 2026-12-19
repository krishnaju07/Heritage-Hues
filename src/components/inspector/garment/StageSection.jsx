import { ColorField, Switch } from '@/components/common';
import { STAGE_BACKGROUNDS } from '@/constants';
import { cn } from '@/utils';
import { InspectorSection } from '../InspectorSection.jsx';
import { ChoiceGrid } from '../controls/ChoiceGrid.jsx';

function StageSwatch({ color, transparent }) {
  return (
    <span
      aria-hidden="true"
      className={cn('block size-6 rounded-full border border-line-strong', transparent && 'bg-checker')}
      style={transparent ? undefined : { background: color }}
    />
  );
}

const OPTIONS = [
  ...STAGE_BACKGROUNDS.map((bg) => ({
    value: bg.id,
    label: bg.label,
    visual: <StageSwatch color={bg.color} transparent={bg.color === null} />,
  })),
  {
    value: 'custom',
    label: 'Custom',
    visual: <span aria-hidden="true" className="block size-6 rounded-full border border-dashed border-line-strong" />,
  },
];

/**
 * Backdrop the garment sits on (the "plate" of the lookbook page): preset
 * grounds, a custom colour and the cast shadow.
 * @param {{ stage: { background: string, color: string|null, shadow: boolean }, swatches: string[], actions: object }} props
 */
export function StageSection({ stage, swatches, actions }) {
  const current = STAGE_BACKGROUNDS.find((bg) => bg.id === stage.background);
  return (
    <InspectorSection id="garment-stage" title="Stage" summary={current?.label ?? 'Custom'} defaultOpen={false}>
      <ChoiceGrid
        legend="Background"
        layout="stack"
        columns={3}
        options={OPTIONS}
        value={stage.background}
        onChange={(background) =>
          actions.updateStage(
            background === 'custom' ? { background, color: stage.color ?? current?.color ?? swatches[0] } : { background },
          )
        }
      />
      {stage.background === 'custom' ? (
        <ColorField
          label="Custom colour"
          value={stage.color ?? swatches[0]}
          swatches={swatches}
          swatchesLabel="Colour story"
          onChange={(color) => actions.updateStage({ background: 'custom', color }, 'stage-color')}
        />
      ) : null}
      <Switch
        label="Cast shadow"
        description="A soft shadow under the garment."
        checked={stage.shadow}
        onCheckedChange={(shadow) => actions.updateStage({ shadow })}
      />
    </InspectorSection>
  );
}
