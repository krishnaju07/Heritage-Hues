import { Frame, Square } from 'lucide-react';
import { getKeepsakeFormat } from '@/assets/keepsakes';
import { Button, TextField } from '@/components/common';
import { CAPS } from '@/constants';
import { projectActions } from '@/stores';
import { sanitizeText } from '@/utils';
import { ColorStorySection } from '../garment/ColorStorySection.jsx';
import { useDraftText } from '../hooks/useDraftText.js';
import { InspectorSection } from '../InspectorSection.jsx';
import { PanelHeader } from '../PanelHeader.jsx';

const clean = (raw) => sanitizeText(raw, CAPS.projectNameLength);

/** The keepsake's only look detail: its (optional) title, which names the download. */
function TitleSection({ name }) {
  const [draft, change] = useDraftText(name, (raw) => projectActions.renameProject(raw, { mergeKey: 'frame-title' }), clean);
  return (
    <InspectorSection id="frame-title" title="Title">
      <TextField
        label="Title (optional)"
        description="Names your keepsake and its download."
        value={draft}
        maxLength={CAPS.projectNameLength}
        onValueChange={change}
      />
    </InspectorSection>
  );
}

/**
 * Inspector for a keepsake frame with nothing selected: what it is and its
 * size, a shortcut to each part (field, window, borders) whose colour, print
 * and border controls open on selection, the colour story and the title.
 * Realism, fabric, stage, garment switching and look details are not offered.
 * @param {{ ctx: object, actions: object }} props
 */
export function FramePanel({ ctx, actions }) {
  const { project, garment } = ctx;
  if (!project || !garment) return null;
  const format = getKeepsakeFormat(garment.keepsakeFormatId);
  const front = garment.views?.front;
  const regions = garment.regions.filter((r) => front?.regions.some((v) => v.id === r.id));
  const borders = garment.borders.filter((b) => front?.borders.some((v) => v.id === b.id));
  const frameActions = {
    ...actions,
    applyColorStory: (colors, name) => actions.applyColorStory(colors, name, { motifs: true }),
  };

  return (
    <div className="grid grid-cols-1 content-start">
      <PanelHeader
        eyebrow={`Keepsake · ${garment.sizeLabel ?? format?.sizeLabel ?? ''}`}
        title={garment.name}
        description={garment.description}
      />
      <InspectorSection id="frame-parts" title="Parts">
        <p className="text-label text-ink-muted">Choose a part to change its colour, print or border.</p>
        <div className="grid grid-cols-2 gap-1.5">
          {regions.map((r) => (
            <Button key={r.id} variant="secondary" size="sm" icon={Square} onClick={() => actions.select({ type: 'region', id: r.id })}>
              {r.label}
            </Button>
          ))}
          {borders.map((b) => (
            <Button key={b.id} variant="secondary" size="sm" icon={Frame} onClick={() => actions.select({ type: 'border', id: b.id })}>
              {b.label}
            </Button>
          ))}
        </div>
      </InspectorSection>
      <ColorStorySection palette={project.palette} actions={frameActions} subject="frame" />
      <TitleSection name={project.name} />
    </div>
  );
}
