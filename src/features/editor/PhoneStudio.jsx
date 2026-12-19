import { useEffect, useState } from 'react';
import { DesignCanvas } from '@/components/canvas';
import { Sheet } from '@/components/common';
import { Inspector } from '@/components/inspector';
import { FrameLibraryPanel, LibraryPanel } from '@/components/library';
import { FloatingToolbar } from '@/components/toolbar';
import { useEditorStore } from '@/stores';
import { useEditorUi } from './EditorUiContext.jsx';
import { FRAME_PHONE_TABS, PhoneTabBar } from './PhoneTabBar.jsx';
import { HIDE_VIEW_SWITCH } from './frame/frameUi.js';
import { useStudioCanvasFit } from './useStudioCanvasFit.js';

const SHEETS = {
  library: { title: 'Library', eyebrow: 'Add to your design' },
  inspect: { title: 'Inspect', eyebrow: 'Selection' },
  layers: { title: 'Layers', eyebrow: 'This side of the garment' },
};
const FRAME_SHEETS = {
  library: { title: 'Building blocks', eyebrow: 'Make it yours' },
  inspect: { title: 'Inspect', eyebrow: 'Selection' },
};
/** Library tab that shows the Composition building block (see components/library/frame). */
const COMPOSITION_TAB = 'uploads';

/**
 * Phone studio (below 768 px): the canvas fills the screen, a bottom tab bar
 * opens the same LibraryPanel and Inspector in bottom sheets, and Keep opens
 * the Export Studio. The sheets follow editorStore.panels, so anything that
 * opens the library or inspector (e.g. "Open the library" in the inspector)
 * opens the matching sheet here; they stop at 60 % of the screen so the
 * garment stays in view above them.
 *
 * In frame mode the library sheet holds the five building blocks, Compose opens
 * it on Composition, and Keep it lives in the top bar.
 *
 * @param {{ chrome: boolean, frameMode?: boolean }} props   chrome = false in preview mode
 */
export function PhoneStudio({ chrome, frameMode = false }) {
  const panels = useEditorStore((s) => s.panels);
  const inspectorTab = useEditorStore((s) => s.inspectorTab);
  const setPanel = useEditorStore((s) => s.setPanel);
  const setInspectorTab = useEditorStore((s) => s.setInspectorTab);
  const libraryTab = useEditorStore((s) => s.libraryTab);
  const setLibraryTab = useEditorStore((s) => s.setLibraryTab);
  const { openExport } = useEditorUi();
  const [sheetContent, setSheetContent] = useState(null);

  // Phones open on a clear canvas; panels left open on a wider screen become closed sheets.
  useEffect(() => {
    const editor = useEditorStore.getState();
    editor.setPanel('library', false);
    editor.setPanel('inspector', false);
  }, []);

  let sheet = null;
  if (panels.library) sheet = frameMode && libraryTab === COMPOSITION_TAB ? 'compose' : 'library';
  else if (panels.inspector) sheet = inspectorTab === 'layers' ? 'layers' : 'inspect';

  const close = () => {
    setPanel('library', false);
    setPanel('inspector', false);
  };

  const onSelect = (id) => {
    if (id === 'keep') {
      close();
      openExport('keepsakes');
      return;
    }
    if (sheet === id) {
      close();
      return;
    }
    if (id === 'library' || id === 'compose') {
      if (frameMode) {
        if (id === 'compose') setLibraryTab(COMPOSITION_TAB);
        else if (libraryTab === COMPOSITION_TAB) setLibraryTab('ajrakh');
      }
      setPanel('inspector', false);
      setPanel('library', true);
      return;
    }
    setInspectorTab(id === 'layers' ? 'layers' : 'design');
    setPanel('library', false);
    setPanel('inspector', true);
  };

  const meta = sheet ? (frameMode ? (FRAME_SHEETS[sheet] ?? FRAME_SHEETS.library) : SHEETS[sheet]) : null;
  const Library = frameMode ? FrameLibraryPanel : LibraryPanel;
  const sheetOpen = chrome && sheet !== null;
  // The garment refits into the strip above an open sheet, so edits stay in view.
  const fit = useStudioCanvasFit({
    preview: !chrome,
    sheet: { open: sheetOpen, content: sheetContent },
  });

  return (
    <>
      <main
        ref={fit.canvasRef}
        aria-label="Design canvas"
        data-coach="canvas"
        className="relative min-h-0 flex-1"
      >
        <DesignCanvas className="absolute inset-0" insets={fit.insets}>
          {chrome ? <FloatingToolbar className={frameMode ? HIDE_VIEW_SWITCH : undefined} /> : null}
        </DesignCanvas>
      </main>
      {chrome ? (
        <PhoneTabBar
          activeSheet={sheet}
          onSelect={onSelect}
          tabs={frameMode ? FRAME_PHONE_TABS : undefined}
        />
      ) : null}
      <Sheet
        open={sheetOpen}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        side="bottom"
        title={meta?.title ?? 'Studio panel'}
        eyebrow={meta?.eyebrow}
        bodyClassName="p-0"
      >
        <div ref={setSheetContent} className="h-[60dvh]">
          {sheet === 'library' || sheet === 'compose' ? (
            <Library variant="sheet" onItemUsed={close} />
          ) : null}
          {sheet === 'inspect' || sheet === 'layers' ? <Inspector className="h-auto" /> : null}
        </div>
      </Sheet>
    </>
  );
}
