import { useId, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PanelRightClose, PanelRightOpen, SlidersHorizontal } from 'lucide-react';
import { DesignCanvas } from '@/components/canvas';
import { IconButton, useReducedMotionSafe } from '@/components/common';
import { Inspector } from '@/components/inspector';
import { LibraryPanel, LibraryRail } from '@/components/library';
import { FloatingToolbar } from '@/components/toolbar';
import { useElementSize } from '@/hooks';
import { useEditorStore } from '@/stores';
import { cn } from '@/utils';
import { overlayFitInsets } from './canvasInsets.js';

/** Slide-in for tablet overlay panels (transform + opacity only). */
function useOverlayMotion(side) {
  const { reduced, transition } = useReducedMotionSafe();
  const x = reduced ? 0 : side === 'left' ? -16 : 16;
  return {
    initial: { opacity: 0, x },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x },
    transition: transition('base'),
  };
}

/**
 * Tablet overlays cover part of the canvas: measure what they cover so "fit"
 * keeps the garment clear of them and the floating toolbar centres in the
 * part of the canvas that is still visible.
 */
function useCoveredCanvas({ tablet, libraryOpen, inspectorOpen }) {
  const canvas = useElementSize();
  const library = useElementSize({ box: 'border-box' });
  const inspector = useElementSize({ box: 'border-box' });
  const left = tablet && libraryOpen ? Math.round(library.width) : 0;
  const right = tablet && inspectorOpen ? Math.round(inspector.width) : 0;
  const insets = useMemo(
    () => overlayFitInsets({ width: canvas.width, height: canvas.height }, { left, right }),
    [canvas.width, canvas.height, left, right],
  );
  return {
    canvasRef: canvas.ref,
    libraryRef: library.ref,
    inspectorRef: inspector.ref,
    insets,
    toolbarArea: { left, right },
  };
}

/**
 * Desktop and tablet studio body: icon rail + library on the left, the canvas
 * with its floating toolbar in the middle, the inspector on the right.
 * Desktop docks both panels side by side; tablet shows one panel at a time as
 * an overlay that leaves most of the canvas visible. Open / closed state lives
 * in editorStore.panels so it survives layout changes.
 *
 * @param {{ layout: 'desktop'|'tablet', chrome: boolean }} props  chrome = false in preview mode
 */
export function StudioWorkspace({ layout, chrome }) {
  const panels = useEditorStore((s) => s.panels);
  const libraryTab = useEditorStore((s) => s.libraryTab);
  const setPanel = useEditorStore((s) => s.setPanel);
  const setLibraryTab = useEditorStore((s) => s.setLibraryTab);
  const libraryId = useId();
  const inspectorId = useId();
  const tablet = layout === 'tablet';
  // Tablet: the library wins when both were left open on a wider screen.
  const showLibrary = chrome && panels.library;
  const showInspector = chrome && panels.inspector && !(tablet && panels.library);
  const leftMotion = useOverlayMotion('left');
  const rightMotion = useOverlayMotion('right');
  const covered = useCoveredCanvas({
    tablet,
    libraryOpen: showLibrary,
    inspectorOpen: showInspector,
  });

  const openPanel = (name, open) => {
    setPanel(name, open);
    if (tablet && open) setPanel(name === 'library' ? 'inspector' : 'library', false);
  };
  const onRailSelect = (tabId) => {
    if (panels.library && libraryTab === tabId) {
      openPanel('library', false);
      return;
    }
    setLibraryTab(tabId);
    openPanel('library', true);
  };

  const inspectorToggle = (
    <IconButton
      icon={showInspector ? PanelRightClose : PanelRightOpen}
      label={showInspector ? 'Hide inspector' : 'Show inspector'}
      active={showInspector}
      aria-controls={showInspector ? inspectorId : undefined}
      tooltipSide="left"
      variant="secondary"
      onClick={() => openPanel('inspector', !showInspector)}
    />
  );

  return (
    <div className="relative flex min-h-0 flex-1">
      {chrome ? (
        <LibraryRail
          activeTab={libraryTab}
          panelOpen={showLibrary}
          onSelect={onRailSelect}
          panelId={libraryId}
          footer={
            tablet ? (
              <IconButton
                icon={SlidersHorizontal}
                label={showInspector ? 'Hide inspector' : 'Inspect selection'}
                active={showInspector}
                tooltipSide="right"
                onClick={() => openPanel('inspector', !showInspector)}
              />
            ) : null
          }
        />
      ) : null}

      {tablet ? (
        <AnimatePresence>
          {showLibrary ? (
            <motion.div
              key="library"
              ref={covered.libraryRef}
              {...leftMotion}
              className="absolute inset-y-0 left-rail z-20 shadow-pop"
            >
              <LibraryPanel
                id={libraryId}
                onCollapse={() => openPanel('library', false)}
                className="h-full"
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      ) : showLibrary ? (
        <LibraryPanel
          id={libraryId}
          onCollapse={() => openPanel('library', false)}
          className="shrink-0"
        />
      ) : null}

      <main
        ref={covered.canvasRef}
        aria-label="Design canvas"
        data-coach="canvas"
        className="relative min-w-0 flex-1"
      >
        <DesignCanvas className="absolute inset-0" insets={covered.insets}>
          {chrome ? (
            <div
              className="pointer-events-none absolute inset-y-0"
              style={{ left: covered.toolbarArea.left, right: covered.toolbarArea.right }}
            >
              <FloatingToolbar />
            </div>
          ) : null}
        </DesignCanvas>
        {chrome ? <div className={cn('absolute right-3 top-3 z-10')}>{inspectorToggle}</div> : null}
      </main>

      {tablet ? (
        <AnimatePresence>
          {showInspector ? (
            <motion.div
              key="inspector"
              id={inspectorId}
              ref={covered.inspectorRef}
              {...rightMotion}
              className="absolute inset-y-0 right-0 z-20 w-inspector border-l border-line shadow-pop"
            >
              <Inspector />
            </motion.div>
          ) : null}
        </AnimatePresence>
      ) : showInspector ? (
        <div id={inspectorId} className="w-inspector shrink-0 border-l border-line">
          <Inspector />
        </div>
      ) : null}
    </div>
  );
}
