import { Shirt } from 'lucide-react';
import { Button } from '@/components/common';
import { PanelHeader } from '../PanelHeader.jsx';
import { ColorStorySection } from './ColorStorySection.jsx';
import { FabricSection } from './FabricSection.jsx';
import { LookDetailsSection } from './LookDetailsSection.jsx';
import { RealismSection } from './RealismSection.jsx';
import { StageSection } from './StageSection.jsx';

/**
 * Inspector when nothing (or the garment) is selected: the garment summary
 * with "change garment", fabric, realism, stage, colour story and look details.
 * @param {{ ctx: object, actions: object, gesture: object }} props
 */
export function GarmentPanel({ ctx, actions, gesture }) {
  const { project, garment } = ctx;
  if (!project || !garment) return null;

  return (
    <div className="grid grid-cols-1 content-start">
      <PanelHeader eyebrow={`Garment · ${garment.category}`} title={garment.name} description={garment.description} />
      <div className="px-4 pb-4">
        <Button variant="secondary" size="sm" icon={Shirt} fullWidth onClick={actions.openGarmentLibrary}>
          Change garment
        </Button>
        <p className="mt-2 text-micro text-ink-subtle">Tip: click a piece of the garment to edit its cloth and prints.</p>
      </div>
      <ColorStorySection palette={project.palette} actions={actions} />
      <FabricSection fabric={project.fabric} actions={actions} gesture={gesture} />
      <RealismSection realism={project.realism} actions={actions} gesture={gesture} />
      <StageSection stage={project.stage} swatches={ctx.swatches} actions={actions} />
      <LookDetailsSection look={project.look} actions={actions} />
    </div>
  );
}
