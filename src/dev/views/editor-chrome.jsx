import { useState } from 'react';
import { UIProviders } from '@/components/common';
import { LibraryRail } from '@/components/library/LibraryRail.jsx';
import { PanelFrame } from '@/components/layout/studio/PanelFrame.jsx';
import { PanelHeader } from '@/components/layout/studio/PanelHeader.jsx';
import { ProjectTitleField } from '@/components/layout/studio/ProjectTitleField.jsx';
import { SaveStatus } from '@/components/layout/studio/SaveStatus.jsx';

/*
 * Lab: the store-free studio chrome pieces — rail, panel frame and header,
 * editable title, every save state.  /lab.html?view=editor-chrome&theme=dark
 */
const params = new URLSearchParams(window.location.search);

function Lab() {
  const [tab, setTab] = useState('ajrakh');
  const [open, setOpen] = useState(true);
  const [name, setName] = useState('Indigo madder kurta');
  const now = new Date().toISOString();
  return (
    <main className="flex h-dvh bg-app text-ink">
      <LibraryRail
        activeTab={tab}
        panelOpen={open}
        panelId="chrome-panel"
        onSelect={(id) => {
          if (open && id === tab) setOpen(false);
          else {
            setTab(id);
            setOpen(true);
          }
        }}
      />
      {open ? (
        <PanelFrame
          id="chrome-panel"
          className="w-panel"
          labelledBy="chrome-title"
          header={
            <PanelHeader
              eyebrow="Library"
              title={tab}
              titleId="chrome-title"
              onCollapse={() => setOpen(false)}
              collapseLabel="Hide library"
            />
          }
        >
          <p className="p-4 text-body text-ink-muted">Panel body scrolls here.</p>
        </PanelFrame>
      ) : null}
      <section className="flex-1 space-y-6 p-8">
        <div className="flex items-center gap-2 rounded-md border border-line bg-surface p-2">
          <ProjectTitleField value={name} onCommit={setName} />
          <SaveStatus status="saved" savedAt={now} />
        </div>
        <p className="text-label text-ink-muted">Committed name: {name}</p>
        <div className="grid max-w-xl gap-2 rounded-md border border-line bg-surface p-3">
          <SaveStatus status="idle" />
          <SaveStatus status="saving" />
          <SaveStatus status="saved" savedAt={now} />
          <SaveStatus status="saved" savedAt={new Date(Date.now() - 6 * 60000).toISOString()} />
          <SaveStatus status="error" onRetry={() => {}} />
          <SaveStatus status="saved" savedAt={now} persistent={false} />
          <SaveStatus status="saved" savedAt={now} compact />
        </div>
      </section>
    </main>
  );
}

/** Lab view: studio chrome without stores. */
export default function EditorChromeView() {
  return (
    <UIProviders theme={params.get('theme') === 'dark' ? 'dark' : 'light'}>
      <Lab />
    </UIProviders>
  );
}
