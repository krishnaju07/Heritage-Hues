import { useEffect, useMemo, useState } from 'react';
import { PanelRight, Redo2, Undo2 } from 'lucide-react';
import { AppProviders } from '@/app/providers.jsx';
import { GARMENTS, getGarment } from '@/assets/garments';
import { Button, IconButton, SegmentedControl, Select, Sheet } from '@/components/common';
import { Inspector } from '@/components/inspector';
import { ProjectPreview } from '@/components/preview';
import { useMediaQuery } from '@/hooks';
import { createProject } from '@/model';
import { projectActions, useEditorStore, useLibraryStore, useProjectStore } from '@/stores';

/*
 * Lab: the Inspector driven by the real stores next to a live engine preview.
 *   /lab.html?view=inspector-playground&garment=kurta&select=region:front-body|border:bottom-border|motifs:3|garment
 *   &tab=layers&view=back&theme=dark
 * Narrow screens show the inspector in a bottom Sheet, as the studio does on phones.
 */
const params = new URLSearchParams(window.location.search);
const initialGarment = GARMENTS.some((g) => g.id === params.get('garment')) ? params.get('garment') : 'kurta';
const SAMPLE_MOTIFS = ['kalamkari-lotus', 'paisley-buta', 'ajrakh-rosette', 'floral-marigold'];

// QA hook (dev lab only): scripts/qa/inspector reads the document and history through it.
window.__inspectorLab = { useProjectStore, useEditorStore };

function placeSampleMotifs(view, count) {
  const existing = useProjectStore.getState().project.motifs[view];
  for (let i = existing.length; i < count; i += 1) {
    projectActions.addMotif(view, {
      source: { kind: 'motif', motifId: SAMPLE_MOTIFS[i % SAMPLE_MOTIFS.length] },
      x: 420 + i * 150,
      y: 560 + (i % 2) * 140,
      width: 150,
      height: 150,
    });
  }
  return useProjectStore.getState().project.motifs[view].slice(0, count).map((m) => m.id);
}

function applySelectParam(value, garment, view) {
  const [type, arg] = (value ?? 'garment').split(':');
  const editor = useEditorStore.getState();
  if (type === 'region') editor.select({ type: 'region', id: arg ?? garment.views[view].regions.at(-1).id });
  else if (type === 'border') editor.select({ type: 'border', id: arg ?? garment.views[view].borders[0].id });
  else if (type === 'motifs') editor.select({ type: 'motifs', ids: placeSampleMotifs(view, Number(arg) || 1) });
  else editor.select({ type: type === 'none' ? 'none' : 'garment' });
}

function SelectionBar({ garment, view }) {
  const selection = useEditorStore((s) => s.selection);
  const regionIds = garment.views[view].regions.map((r) => r.id);
  const borderIds = [...new Set(garment.views[view].borders.map((b) => b.id))];
  const label = (list, id) => list.find((r) => r.id === id)?.label ?? id;
  const select = (value) => applySelectParam(value, garment, view);
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Button size="sm" variant={selection.type === 'garment' ? 'primary' : 'secondary'} onClick={() => select('garment')}>
        Garment
      </Button>
      <Select
        label="Piece"
        value={selection.type === 'region' ? selection.id : ''}
        placeholder="Choose a piece"
        options={regionIds.map((id) => ({ value: id, label: label(garment.regions, id) }))}
        onChange={(id) => select(`region:${id}`)}
      />
      <Select
        label="Border"
        value={selection.type === 'border' ? selection.id : ''}
        placeholder="Choose a border"
        options={borderIds.map((id) => ({ value: id, label: label(garment.borders, id) }))}
        onChange={(id) => select(`border:${id}`)}
      />
      <Button size="sm" variant="secondary" onClick={() => select('motifs:1')}>
        One motif
      </Button>
      <Button size="sm" variant="secondary" onClick={() => select('motifs:3')}>
        Three motifs
      </Button>
    </div>
  );
}

function HistoryControls() {
  const past = useProjectStore((s) => s.past.length);
  const future = useProjectStore((s) => s.future.length);
  return (
    <div className="flex items-center gap-1">
      <IconButton icon={Undo2} label="Undo" shortcut="mod+z" disabled={!past} onClick={() => useProjectStore.getState().undo()} />
      <IconButton icon={Redo2} label="Redo" shortcut="mod+shift+z" disabled={!future} onClick={() => useProjectStore.getState().redo()} />
      <span className="tabular text-label text-ink-muted" data-testid="history">
        {past} undo · {future} redo
      </span>
    </div>
  );
}

function Playground() {
  const project = useProjectStore((s) => s.project);
  const view = useEditorStore((s) => s.view);
  const narrow = useMediaQuery('(max-width: 767px)');
  const [sheetOpen, setSheetOpen] = useState(false);
  const garment = useMemo(() => (project ? getGarment(project.garmentId) : null), [project]);

  useEffect(() => {
    const startView = params.get('view') === 'back' ? 'back' : 'front';
    useProjectStore.getState().replace(createProject({ garmentId: initialGarment, name: 'Inspector study' }));
    useLibraryStore.getState().load();
    useEditorStore.getState().setView(startView);
    if (params.get('tab') === 'layers') useEditorStore.getState().setInspectorTab('layers');
    applySelectParam(params.get('select'), getGarment(initialGarment), startView);
  }, []);

  if (!project || !garment) return <p className="p-10 type-eyebrow">Preparing the study…</p>;

  return (
    <div className="grid h-dvh grid-rows-[auto_1fr] bg-app text-ink md:grid-cols-[1fr_var(--spacing-inspector)]">
      <header className="flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-line bg-surface px-5 py-3 md:col-span-2">
        <div className="mr-auto">
          <p className="type-eyebrow text-accent-text">Lab · Inspector</p>
          <h1 className="type-serif text-heading">{project.name}</h1>
        </div>
        <SelectionBar garment={garment} view={view} />
        <SegmentedControl
          label="View"
          value={view}
          options={[
            { value: 'front', label: 'Front' },
            { value: 'back', label: 'Back' },
          ]}
          onChange={(next) => useEditorStore.getState().setView(next)}
        />
        <HistoryControls />
        {narrow ? (
          <Button size="sm" icon={PanelRight} onClick={() => setSheetOpen(true)}>
            Inspector
          </Button>
        ) : null}
      </header>
      <main className="grid min-h-0 place-items-center overflow-auto bg-dotgrid p-6">
        <ProjectPreview project={project} view={view} width={520} className="w-full max-w-[32rem] shadow-panel" />
      </main>
      {narrow ? (
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen} side="bottom" title="Inspector">
          <div className="h-[70dvh]">
            <Inspector />
          </div>
        </Sheet>
      ) : (
        <div className="min-h-0 border-l border-line shadow-panel">
          <Inspector />
        </div>
      )}
    </div>
  );
}

/** Lab view: Inspector + live preview over the real stores. */
export default function InspectorPlayground() {
  return (
    <AppProviders theme={params.get('theme') === 'dark' ? 'dark' : 'light'}>
      <Playground />
    </AppProviders>
  );
}
