import { useId } from 'react';
import { isFrame } from '@/assets/garments';
import { Skeleton, Tabs } from '@/components/common';
import { getBorderStyle, getMotifsByIds, getRegionStyle } from '@/model';
import { useEditorStore } from '@/stores';
import { cn } from '@/utils';
import { BorderPanel } from './border/BorderPanel.jsx';
import { FramePanel } from './frame/FramePanel.jsx';
import { GarmentPanel } from './garment/GarmentPanel.jsx';
import { useGesture } from './hooks/useGesture.js';
import { useInspectorActions } from './hooks/useInspectorActions.js';
import { useInspectorContext } from './hooks/useInspectorContext.js';
import { LayersPanel } from './layers/LayersPanel.jsx';
import { MotifPanel } from './motifs/MotifPanel.jsx';
import { RegionPanel } from './region/RegionPanel.jsx';

// Store values are 'design' | 'layers' (INSPECTOR_TABS); the first tab reads "Properties".
const TABS = [
  { value: 'design', label: 'Properties' },
  { value: 'layers', label: 'Layers' },
];

function PropertiesPanel({ ctx, actions, gesture }) {
  const { selection, project } = ctx;
  if (selection.type === 'region' && getRegionStyle(project, selection.id)) {
    return <RegionPanel key={selection.id} regionId={selection.id} ctx={ctx} actions={actions} gesture={gesture} />;
  }
  if (selection.type === 'border' && getBorderStyle(project, selection.id)) {
    return <BorderPanel key={selection.id} slotId={selection.id} ctx={ctx} actions={actions} gesture={gesture} />;
  }
  if (selection.type === 'motifs' && getMotifsByIds(project, ctx.view, selection.ids).length > 0) {
    return <MotifPanel ctx={ctx} ids={selection.ids} actions={actions} gesture={gesture} />;
  }
  // Keepsake frames (docs/EXPERIENCE.md §3): no realism, fabric, stage or garment switching.
  if (isFrame(ctx.garment)) return <FramePanel ctx={ctx} actions={actions} />;
  return <GarmentPanel ctx={ctx} actions={actions} gesture={gesture} />;
}

function LoadingState() {
  return (
    <div className="grid gap-4 p-4" aria-busy="true" aria-label="Loading the design">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}

/**
 * Context-aware properties inspector (ARCHITECTURE §16). Reads the selection
 * from the editor store and edits the open project through project actions;
 * every edit is undoable and slider drags undo in one step. Width-flexible:
 * docked beside the canvas (about 18.5rem) or inside a mobile Sheet.
 *
 * @param {{ className?: string }} props
 */
export function Inspector({ className }) {
  const ctx = useInspectorContext();
  const actions = useInspectorActions(ctx);
  const gesture = useGesture();
  const tab = useEditorStore((s) => s.inspectorTab) === 'layers' ? 'layers' : 'design';
  const panelId = useId();

  return (
    <aside aria-label="Inspector" className={cn('flex h-full min-h-0 w-full flex-col bg-surface text-ink', className)}>
      <div className="shrink-0 border-b border-line px-3 pt-2.5 pb-2">
        <Tabs
          label="Inspector view"
          value={tab}
          onValueChange={actions.setInspectorTab}
          items={TABS}
          size="sm"
          fullWidth
          controls={panelId}
        />
      </div>
      <div id={panelId} role="tabpanel" aria-label={tab === 'layers' ? 'Layers' : 'Properties'} className="min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-thin">
        {!ctx.project || !ctx.garment ? (
          <LoadingState />
        ) : tab === 'layers' ? (
          <LayersPanel ctx={ctx} actions={actions} />
        ) : (
          <PropertiesPanel ctx={ctx} actions={actions} gesture={gesture} />
        )}
      </div>
    </aside>
  );
}
