import { useEffect, useRef, useState } from 'react';
import { Download, FileStack } from 'lucide-react';
import { GARMENTS } from '@/assets/garments';
import { Button, Select, ToastProvider, TooltipProvider } from '@/components/common';
import { ExportStudio } from '@/features/export';
import { createMotifInstance, createProject } from '@/model';
import { projectRepo } from '@/services';
import { useCollectionStore, useProjectStore } from '@/stores';
import { getErrorMessage, reportError } from '@/utils';

/*
 * Lab: the Export Studio over a real project made with createProject.
 *   /lab.html?view=export-studio&garment=saree&open=keepsakes|files&filed=1&theme=dark
 * `filed=1` opens the first look of a three-look lab collection (saved to local
 * storage once, then reused) so the collection presentation can be exercised.
 * `motif=1` places a 240 × 240 Kalamkari lotus on the front, for placed-motif exports.
 */
const params = new URLSearchParams(window.location.search);
const initialGarment = GARMENTS.some((g) => g.id === params.get('garment')) ? params.get('garment') : 'kurta';
const initialOpen = ['keepsakes', 'files'].includes(params.get('open')) ? params.get('open') : null;
const filed = params.get('filed') === '1';
const withMotif = params.get('motif') === '1';

const LAB_COLLECTION = 'Monsoon Edit (lab)';
const COMPANION_GARMENTS = ['saree', 'lehenga', 'blouse'];

/**
 * Open a lab project in the project store. With `filed=1` it is the first look of a lab
 * collection of three (created once through the collection store, then reused).
 */
async function openLabProject(garmentId) {
  const name = `${GARMENTS.find((g) => g.id === garmentId)?.name ?? 'Garment'} study`;
  if (!filed) {
    const project = createProject({ garmentId, name });
    const lotus = createMotifInstance({ source: { kind: 'motif', motifId: 'kalamkari-lotus' }, x: 600, y: 700, width: 240, height: 240 });
    useProjectStore.getState().replace(withMotif ? { ...project, motifs: { ...project.motifs, front: [...project.motifs.front, lotus] } } : project);
    return;
  }
  const store = useCollectionStore.getState();
  await store.load();
  let collection = useCollectionStore.getState().collections.find((c) => c.name === LAB_COLLECTION);
  if (!collection) {
    collection = await store.createCollection({ name: LAB_COLLECTION, description: 'Three looks for exercising presentation exports.' });
    const garments = [garmentId, ...COMPANION_GARMENTS.filter((id) => id !== garmentId).slice(0, 2)];
    for (const [index, id] of garments.entries()) {
      await useCollectionStore.getState().createLook(collection.id, { garmentId: id, name: index === 0 ? name : `Look ${index + 1}` });
    }
    collection = useCollectionStore.getState().collections.find((c) => c.id === collection.id);
  }
  const project = await projectRepo.get(collection.projectIds[0]);
  useProjectStore.getState().replace(project);
}

function ExportStudioLab() {
  const [garmentId, setGarmentId] = useState(initialGarment);
  const [open, setOpen] = useState(initialOpen);
  const [tab, setTab] = useState(initialOpen ?? 'keepsakes');
  const [error, setError] = useState(null);
  const project = useProjectStore((state) => state.project);

  const hasProject = Boolean(project);
  const openedFor = useRef(null);

  // Re-open when the garment changes, and also when the store comes back empty (a hot
  // reload of the store module while other modules are being edited).
  useEffect(() => {
    if (hasProject && openedFor.current === garmentId) return;
    openedFor.current = garmentId;
    setError(null);
    openLabProject(garmentId).catch((cause) => {
      reportError(cause, 'export-studio lab');
      setError(getErrorMessage(cause, 'The lab project could not be created.'));
    });
  }, [garmentId, hasProject]);

  const show = (next) => {
    setTab(next);
    setOpen(next);
  };

  return (
    <main className="min-h-dvh bg-app p-6 text-ink sm:p-10">
      <p className="type-eyebrow text-accent-text">Lab · export-ui</p>
      <h1 className="type-serif mt-2 text-title">Export Studio</h1>
      <p className="mt-2 max-w-prose text-body text-ink-muted">
        {error ?? (project ? `Open project: ${project.name} (${project.id}).` : 'Creating a project…')}
      </p>
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <div className="w-56">
          <Select
            label="Garment"
            value={garmentId}
            options={GARMENTS.map((garment) => ({ value: garment.id, label: garment.name }))}
            onChange={setGarmentId}
          />
        </div>
        <Button variant="primary" icon={Download} onClick={() => show('keepsakes')} disabled={!project}>
          Keepsakes
        </Button>
        <Button icon={FileStack} onClick={() => show('files')} disabled={!project}>
          Design files
        </Button>
      </div>
      <ExportStudio open={Boolean(open) && Boolean(project)} onClose={() => setOpen(null)} initialTab={tab} />
    </main>
  );
}

/** Lab view: Export Studio over a real project, with a garment switcher. (The lab sets the theme itself.) */
export default function ExportStudioView() {
  return (
    <TooltipProvider>
      <ToastProvider>
        <ExportStudioLab />
      </ToastProvider>
    </TooltipProvider>
  );
}
