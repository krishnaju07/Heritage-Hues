import { useEffect, useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '@/app/providers.jsx';
import { Button } from '@/components/common';
import { StudioTopBar } from '@/components/layout/studio';
import { createProject } from '@/model';
import { projectActions, useProjectStore } from '@/stores';

/*
 * Lab: the studio top bar at three widths with every save state.
 *   /lab.html?view=editor-topbar&theme=dark
 */
const params = new URLSearchParams(window.location.search);
const SHORTCUTS = {
  undo: 'mod+z',
  redo: 'mod+shift+z, ctrl+y',
  preview: 'p',
  shortcuts: '?',
  export: 'mod+e',
};

function Log({ entries }) {
  return (
    <ol aria-label="Actions" className="mt-4 space-y-1 text-label text-ink-muted">
      {entries.map((entry, i) => (
        <li key={`${entry}-${i}`}>{entry}</li>
      ))}
    </ol>
  );
}

function Lab() {
  const [ready, setReady] = useState(false);
  const [log, setLog] = useState([]);
  const note = (text) => () => setLog((l) => [text, ...l].slice(0, 6));

  useEffect(() => {
    useProjectStore
      .getState()
      .replace(createProject({ garmentId: 'kurta', name: 'Indigo madder kurta' }));
    projectActions.updateRegion('front-body', { color: '#2d3f63' });
    useProjectStore
      .getState()
      .reportSave({ status: 'saved', savedAt: new Date().toISOString(), error: null });
    setReady(true);
  }, []);
  if (!ready) return null;

  const common = {
    onRename: (name) => {
      projectActions.renameProject(name);
      note(`Renamed to “${name}”`)();
    },
    onExport: note('Export opened'),
    onNewProject: note('New design opened'),
    onShortcuts: note('Shortcuts opened'),
    onPreview: note('Preview'),
    onPresent: note('Present'),
    onRetrySave: note('Retry save'),
    shortcuts: SHORTCUTS,
  };
  const setSave = (status) => () =>
    useProjectStore
      .getState()
      .reportSave({
        status,
        savedAt: status === 'saved' ? new Date().toISOString() : null,
        error: null,
      });

  return (
    <main className="min-h-dvh space-y-8 bg-app p-6 text-ink">
      <section className="space-y-2">
        <p className="type-eyebrow text-ink-subtle">Desktop · 1440</p>
        <div className="overflow-hidden rounded-md border border-line">
          <StudioTopBar layout="desktop" {...common} />
        </div>
      </section>
      <section className="max-w-[1024px] space-y-2">
        <p className="type-eyebrow text-ink-subtle">Tablet · 1024</p>
        <div className="overflow-hidden rounded-md border border-line">
          <StudioTopBar layout="tablet" {...common} persistent={false} />
        </div>
      </section>
      <section className="max-w-[390px] space-y-2">
        <p className="type-eyebrow text-ink-subtle">Phone · 390</p>
        <div className="overflow-hidden rounded-md border border-line">
          <StudioTopBar layout="phone" {...common} />
        </div>
      </section>
      <section className="flex flex-wrap gap-2">
        <Button size="sm" onClick={setSave('saving')}>
          Saving
        </Button>
        <Button size="sm" onClick={setSave('saved')}>
          Saved
        </Button>
        <Button size="sm" onClick={setSave('error')}>
          Failed
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => projectActions.updateRegion('collar', { color: '#6b1e2e' })}
        >
          Make an edit (enables undo)
        </Button>
      </section>
      <Log entries={log} />
    </main>
  );
}

/** Lab view: StudioTopBar. */
export default function EditorTopBarView() {
  return (
    <AppProviders theme={params.get('theme') === 'dark' ? 'dark' : 'light'}>
      {/* The home link is a router Link; the lab has no app router. */}
      <MemoryRouter>
        <Lab />
      </MemoryRouter>
    </AppProviders>
  );
}
