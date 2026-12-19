import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getGarment, isFrame } from '@/assets/garments';
import { StudioTopBar } from '@/components/layout/studio';
import { UPLOAD_ACCEPT, useLibraryUploads } from '@/components/library';
import { ExportStudio, KeepItDialog } from '@/features/export';
import { NewProjectDialog } from '@/features/projects';
import { useFileDrop } from '@/hooks';
import { projectActions, useEditorStore, useProjectStore } from '@/stores';
import { CoachMarks } from './CoachMarks.jsx';
import { EditorLoadError } from './EditorLoadError.jsx';
import { EditorSkeleton } from './EditorSkeleton.jsx';
import { EditorUiProvider, useEditorUi } from './EditorUiContext.jsx';
import { FileDropOverlay } from './FileDropOverlay.jsx';
import { FRAME_COACH_STEPS, FRAME_ONBOARDING_KEY } from './onboarding.js';
import { PhoneStudio } from './PhoneStudio.jsx';
import { PresentMode } from './present/PresentMode.jsx';
import { PreviewBar } from './PreviewBar.jsx';
import { ShortcutsDialog } from './ShortcutsDialog.jsx';
import { comboFor } from './shortcuts.js';
import { StudioWorkspace } from './StudioWorkspace.jsx';
import { useEditorCommands } from './useEditorCommands.js';
import { useEditorSession } from './useEditorSession.js';
import { useEditorShortcuts } from './useEditorShortcuts.js';
import { useOnboarding } from './useOnboarding.js';
import { useStudioLayout } from './useStudioLayout.js';

const TOP_BAR_SHORTCUTS = Object.freeze({
  undo: comboFor('undo'),
  redo: comboFor('redo'),
  preview: comboFor('preview'),
  shortcuts: comboFor('shortcuts'),
  export: comboFor('export'),
});

/** Files dropped anywhere on the studio go to the personal library. */
function useStudioFileDrop() {
  const { uploadFiles, rejectFiles } = useLibraryUploads();
  const setLibraryTab = useEditorStore((s) => s.setLibraryTab);
  const setPanel = useEditorStore((s) => s.setPanel);
  const { isOver, dropProps } = useFileDrop({
    accept: UPLOAD_ACCEPT,
    onReject: rejectFiles,
    onFiles: async (files) => {
      const added = await uploadFiles(files);
      if (added.length > 0) {
        setLibraryTab('uploads');
        setPanel('library', true);
      }
    },
  });
  // The library's own drop zone handles (and prevents) its drops first.
  const props = useMemo(
    () => ({
      ...dropProps,
      onDrop: (event) => {
        if (!event.defaultPrevented) dropProps.onDrop(event);
      },
    }),
    [dropProps],
  );
  return { isOver, dropProps: props };
}

function Studio({ session }) {
  const layout = useStudioLayout();
  const mode = useEditorStore((s) => s.mode);
  const setMode = useEditorStore((s) => s.setMode);
  const project = useProjectStore((s) => s.project);
  const garment = getGarment(project?.garmentId);
  // Keepsake frames (docs/EXPERIENCE.md §3): the same studio, reduced to the building blocks.
  const frameMode = isFrame(garment);
  const ui = useEditorUi();
  const navigate = useNavigate();
  const [keepItOpen, setKeepItOpen] = useState(false);
  const openKeepIt = useCallback(() => setKeepItOpen(true), []);
  const commands = useEditorCommands({
    openExport: frameMode ? openKeepIt : ui.openExport,
    toggleShortcuts: ui.toggleShortcuts,
    saveNow: session.saveNow,
    frameMode,
  });
  useEditorShortcuts(commands, mode);
  const dialogOpen = ui.anyDialogOpen || keepItOpen;
  const onboarding = useOnboarding({
    ready: mode === 'edit' && !dialogOpen,
    ...(frameMode ? { steps: FRAME_COACH_STEPS, storageKey: FRAME_ONBOARDING_KEY } : {}),
  });
  const drop = useStudioFileDrop();
  const chrome = mode === 'edit';

  if (!project || !garment) return <EditorSkeleton />;

  return (
    <div
      className="relative flex h-dvh flex-col overflow-hidden bg-app text-ink"
      // Keepsake frames have no uploads library, so files dropped on them are not taken.
      {...(frameMode ? {} : drop.dropProps)}
    >
      {chrome ? (
        <StudioTopBar
          layout={layout}
          onRename={(name) => projectActions.renameProject(name)}
          onExport={() => ui.openExport('keepsakes')}
          onNewProject={frameMode ? () => navigate('/create?step=choose') : ui.openNewProject}
          onShortcuts={ui.openShortcuts}
          onPreview={() => setMode('preview')}
          onPresent={() => setMode('present')}
          onRetrySave={commands.save}
          persistent={session.persistent}
          shortcuts={TOP_BAR_SHORTCUTS}
          frameMode={frameMode}
          onKeepIt={openKeepIt}
        />
      ) : null}

      {layout === 'phone' ? (
        <PhoneStudio chrome={chrome} frameMode={frameMode} />
      ) : (
        <StudioWorkspace layout={layout} chrome={chrome} frameMode={frameMode} />
      )}

      {mode === 'preview' ? (
        <PreviewBar projectName={project.name} onExit={() => setMode('edit')} />
      ) : null}
      {mode === 'present' ? (
        <PresentMode project={project} garment={garment} onExit={() => setMode('edit')} />
      ) : null}

      <ExportStudio
        open={ui.exportDialog.open}
        onClose={ui.closeExport}
        initialTab={ui.exportDialog.tab}
      />
      {frameMode ? <KeepItDialog open={keepItOpen} onClose={() => setKeepItOpen(false)} /> : null}
      <NewProjectDialog
        open={ui.newProjectOpen}
        onClose={ui.closeNewProject}
        defaultCollectionId={project.collectionId}
        defaultGarmentId={project.garmentId}
      />
      <ShortcutsDialog
        open={ui.shortcutsOpen}
        onClose={ui.closeShortcuts}
        onStartTour={onboarding.restart}
      />
      {!dialogOpen && chrome ? <CoachMarks onboarding={onboarding} /> : null}
      <FileDropOverlay visible={!frameMode && drop.isOver} />
    </div>
  );
}

/**
 * The Atelier (route /studio/:projectId): loads the design, keeps it saved,
 * and lays out the studio for desktop, tablet and phone, with preview and
 * present modes, every keyboard shortcut, first-visit coach marks and
 * drag-and-drop uploads.
 */
export default function EditorPage() {
  const { projectId } = useParams();
  const session = useEditorSession(projectId);

  if (session.state === 'not-found') return <EditorLoadError kind="not-found" />;
  if (session.state === 'error') return <EditorLoadError kind="error" onRetry={session.retry} />;
  if (session.state === 'loading') return <EditorSkeleton />;

  return (
    <EditorUiProvider>
      <Studio session={session} />
    </EditorUiProvider>
  );
}
