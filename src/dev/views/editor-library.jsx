import { useEffect, useState } from 'react';
import { AppProviders } from '@/app/providers.jsx';
import { GARMENTS, getGarment } from '@/assets/garments';
import { Button } from '@/components/common';
import { LibraryPanel, LibraryRail } from '@/components/library';
import { createProject } from '@/model';
import { useEditorStore, useProjectStore } from '@/stores';

/*
 * Lab: the studio library on its own, against the real stores.
 *   /lab.html?view=editor-library&garment=kurta&tab=ajrakh&search=lotus&select=region:front-body|border:bottom-border
 *   &variant=sheet&theme=dark
 */
const params = new URLSearchParams(window.location.search);
const garmentId = GARMENTS.some((g) => g.id === params.get('garment'))
  ? params.get('garment')
  : 'kurta';

function setUp() {
  const editor = useEditorStore.getState();
  useProjectStore.getState().replace(createProject({ garmentId, name: 'Library lab' }));
  editor.resetForProject();
  editor.setPanel('library', true);
  if (params.get('tab')) editor.setLibraryTab(params.get('tab'));
  editor.setLibrarySearch(params.get('search') ?? '');
  const [type, id] = (params.get('select') ?? 'none').split(':');
  editor.select(type === 'region' || type === 'border' ? { type, id } : { type: 'none' });
}

function SelectionReadout() {
  const selection = useEditorStore((s) => s.selection);
  const project = useProjectStore((s) => s.project);
  const garment = getGarment(project?.garmentId);
  const motifs = project?.motifs.front.length ?? 0;
  const label =
    selection.type === 'region'
      ? garment?.regions.find((r) => r.id === selection.id)?.label
      : selection.type === 'border'
        ? garment?.borders.find((b) => b.id === selection.id)?.label
        : selection.type;
  return (
    <div className="space-y-3 text-body">
      <p className="type-eyebrow text-ink-subtle">Lab state</p>
      <p>
        Garment: <strong>{garment?.name}</strong>
      </p>
      <p>
        Selection: <strong>{label ?? 'none'}</strong>
      </p>
      <p>
        Motifs on the front: <strong className="tabular">{motifs}</strong>
      </p>
      <p>
        Fabric: <strong>{project?.fabric.textureId}</strong>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() =>
            useEditorStore
              .getState()
              .select({ type: 'region', id: garment.views.front.regions.at(-1).id })
          }
        >
          Select a region
        </Button>
        <Button
          size="sm"
          onClick={() =>
            useEditorStore
              .getState()
              .select({ type: 'border', id: garment.views.front.borders[0].id })
          }
        >
          Select a border
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => useEditorStore.getState().clearSelection()}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}

function Lab() {
  const [ready, setReady] = useState(false);
  const panelOpen = useEditorStore((s) => s.panels.library);
  const tab = useEditorStore((s) => s.libraryTab);
  useEffect(() => {
    setUp();
    setReady(true);
  }, []);
  if (!ready) return null;
  if (params.get('variant') === 'sheet') {
    return (
      <main className="mx-auto h-dvh max-w-sm overflow-y-auto border-x border-line bg-surface">
        <LibraryPanel variant="sheet" />
      </main>
    );
  }
  return (
    <main className="flex h-dvh bg-app text-ink">
      <LibraryRail
        activeTab={tab}
        panelOpen={panelOpen}
        panelId="lab-library"
        onSelect={(id) => {
          const editor = useEditorStore.getState();
          if (editor.panels.library && editor.libraryTab === id) editor.setPanel('library', false);
          else {
            editor.setLibraryTab(id);
            editor.setPanel('library', true);
          }
        }}
      />
      {panelOpen ? (
        <LibraryPanel
          id="lab-library"
          onCollapse={() => useEditorStore.getState().setPanel('library', false)}
        />
      ) : null}
      <section className="flex-1 p-8">
        <SelectionReadout />
      </section>
    </main>
  );
}

/** Lab view: LibraryPanel + rail. */
export default function EditorLibraryView() {
  return (
    <AppProviders theme={params.get('theme') === 'dark' ? 'dark' : 'light'}>
      <Lab />
    </AppProviders>
  );
}
