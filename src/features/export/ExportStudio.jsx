import { useState } from 'react';
import { FileStack, Gift } from 'lucide-react';
import { Dialog, EmptyState, Sheet, Tabs } from '@/components/common';
import { useMediaQuery } from '@/hooks';
import { DesignFilesTab } from './files/DesignFilesTab.jsx';
import { useDesignFileOptions } from './hooks/useDesignFileOptions.js';
import { useExportContext } from './hooks/useExportContext.js';
import { useExportJob } from './hooks/useExportJob.js';
import { useExportPrerequisites } from './hooks/useExportPrerequisites.js';
import { useKeepsakeOptions } from './hooks/useKeepsakeOptions.js';
import { KeepsakesTab } from './keepsakes/KeepsakesTab.jsx';

const TABS = [
  { id: 'keepsakes', label: 'Keepsakes', icon: Gift },
  { id: 'files', label: 'Design files', icon: FileStack },
];

/**
 * Tab state, both tabs' choices and the running export live here, so switching tabs keeps
 * choices. While an export runs the other tab is locked; closing the dialog cancels it.
 */
function ExportStudioBody({ context, initialTab }) {
  const [tab, setTab] = useState(TABS.some((entry) => entry.id === initialTab) ? initialTab : 'keepsakes');
  const keepsakes = useKeepsakeOptions(context);
  const files = useDesignFileOptions(context);
  const job = useExportJob();
  useExportPrerequisites(context.project);

  return (
    <Tabs
      value={tab}
      onChange={setTab}
      label="Export type"
      tabs={TABS.map((entry) => ({ value: entry.id, label: entry.label, icon: entry.icon, disabled: job.isRunning && entry.id !== tab }))}
      listClassName="shrink-0 border-b border-line px-4 sm:px-6"
      className="flex min-h-0 flex-1 flex-col"
      panelClassName="flex min-h-0 flex-1 flex-col"
    >
      {tab === 'keepsakes' ? (
        <KeepsakesTab context={context} state={keepsakes} job={job} />
      ) : (
        <DesignFilesTab context={context} state={files} job={job} />
      )}
    </Tabs>
  );
}

/**
 * Export Studio: keep the open design as a free keepsake (bookmark, postcard, prints,
 * wallpaper, social card, magnet) or export professional design files (canvas, garment,
 * pattern tile, border, motif, collection presentation). A large dialog on tablets and
 * desktops, a full-height sheet on phones. Reads the open project from useProjectStore and
 * the current view from useEditorStore.
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {'keepsakes'|'files'} [props.initialTab='keepsakes']
 */
export function ExportStudio({ open, onClose, initialTab = 'keepsakes' }) {
  const isPhone = !useMediaQuery('(min-width: 768px)', { defaultValue: true });
  const context = useExportContext();
  const shared = {
    open,
    onOpenChange: (next) => {
      if (!next) onClose();
    },
    eyebrow: 'Export Studio',
    title: context ? context.project.name : 'Nothing to export yet',
    bodyClassName: 'flex flex-col overflow-hidden p-0',
  };
  const body = context ? (
    <ExportStudioBody key={context.project.id} context={context} initialTab={initialTab} />
  ) : (
    <div className="flex flex-1 items-center justify-center p-8">
      <EmptyState title="Open a design to export it" description="Keepsakes and design files are made from the design open in the Atelier." />
    </div>
  );

  if (isPhone) {
    return (
      <Sheet {...shared} side="bottom" className="h-dvh max-h-dvh rounded-none border-t-0">
        {body}
      </Sheet>
    );
  }
  return (
    <Dialog {...shared} size="xl" className="h-[min(54rem,calc(100dvh-3rem))] sm:max-w-[min(76rem,calc(100vw-3rem))]">
      {body}
    </Dialog>
  );
}
