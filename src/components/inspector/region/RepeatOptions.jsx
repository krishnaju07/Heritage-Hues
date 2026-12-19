import { Dices } from 'lucide-react';
import { Button, Switch } from '@/components/common';
import { LIMITS } from '@/constants';
import { LimitSlider } from '../controls/LimitSlider.jsx';

const FRACTION = { min: 0, max: 1, step: 0.01 };
const SEED_LIMIT = 2 ** 31 - 1;

/** New scatter seed, never equal to the current one. */
function rerollSeed(current) {
  let seed = current;
  while (seed === current) seed = 1 + Math.floor(Math.random() * (SEED_LIMIT - 1));
  return seed;
}

/**
 * Controls that only apply to one repeat style: scatter (seed, density,
 * jitter, random rotation), radial (count, rings, centre) and single
 * placement (position). Tiling repeats have none and render nothing.
 * @param {{ layer: object, onChange: (patch: object, mergeKey?: string) => void, gesture: object }} props
 */
export function RepeatOptions({ layer, onChange, gesture }) {
  const key = (field) => `print-${field}:${layer.id}`;

  if (layer.repeat === 'scatter') {
    const { scatter } = layer;
    return (
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-label text-ink-muted">
            Arrangement no. <span className="tabular text-ink">{scatter.seed}</span>
          </span>
          <Button
            variant="secondary"
            size="sm"
            icon={Dices}
            onClick={() => onChange({ scatter: { seed: rerollSeed(scatter.seed) } })}
          >
            Shuffle
          </Button>
        </div>
        <LimitSlider
          label="Density"
          limit={LIMITS.scatterDensity}
          scale="percent"
          value={scatter.density}
          gesture={gesture}
          onChange={(density) => onChange({ scatter: { density } }, key('density'))}
        />
        <LimitSlider
          label="Jitter"
          limit={LIMITS.scatterJitter}
          scale="percent"
          value={scatter.jitter}
          gesture={gesture}
          onChange={(jitter) => onChange({ scatter: { jitter } }, key('jitter'))}
        />
        <Switch
          label="Random rotation"
          checked={scatter.randomRotation}
          onCheckedChange={(randomRotation) => onChange({ scatter: { randomRotation } })}
        />
      </div>
    );
  }

  if (layer.repeat === 'radial') {
    const { radial } = layer;
    return (
      <div className="grid gap-3">
        <LimitSlider
          label="Motifs per ring"
          limit={LIMITS.radialCount}
          scale="count"
          value={radial.count}
          gesture={gesture}
          onChange={(count) => onChange({ radial: { count } }, key('count'))}
        />
        <LimitSlider
          label="Rings"
          limit={LIMITS.radialRings}
          scale="count"
          value={radial.rings}
          gesture={gesture}
          onChange={(rings) => onChange({ radial: { rings } }, key('rings'))}
        />
        <LimitSlider
          label="Centre across"
          limit={FRACTION}
          scale="percent"
          value={radial.cx}
          gesture={gesture}
          onChange={(cx) => onChange({ radial: { cx } }, key('cx'))}
        />
        <LimitSlider
          label="Centre down"
          limit={FRACTION}
          scale="percent"
          value={radial.cy}
          gesture={gesture}
          onChange={(cy) => onChange({ radial: { cy } }, key('cy'))}
        />
      </div>
    );
  }

  if (layer.repeat === 'single') {
    const { single } = layer;
    return (
      <div className="grid gap-3">
        <LimitSlider
          label="Position across"
          limit={FRACTION}
          scale="percent"
          value={single.x}
          gesture={gesture}
          onChange={(x) => onChange({ single: { x } }, key('single-x'))}
        />
        <LimitSlider
          label="Position down"
          limit={FRACTION}
          scale="percent"
          value={single.y}
          gesture={gesture}
          onChange={(y) => onChange({ single: { y } }, key('single-y'))}
        />
      </div>
    );
  }

  return null;
}
