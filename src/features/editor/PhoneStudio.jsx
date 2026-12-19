import { useState } from 'react';
import { DesignCanvas } from '@/components/canvas';
import { Sheet } from '@/components/common';
import { Inspector } from '@/components/inspector';
import { LibraryPanel } from '@/components/library';
import { FloatingToolbar } from '@/components/toolbar';
import { useEditorStore } from '@/stores';
import { useEditorUi } from './EditorUiContext.jsx';
import { PhoneTabBar } from './PhoneTabBar.jsx';

const SHEETS = {
  library: { title: 'Library', eyebrow: 'Add to your design' },
  inspect: { title: 'Inspect', eyebrow: 'Selection' },
  layers: { title: 'Layers', eyebrow: 'This side of the garment' },
};

/**
 * Phone studio (below 768 px): the canvas fills the screen, a bottom tab bar
 * opens the same LibraryPanel and Inspector in bottom sheets, and Keep opens
 * the Export Studio. Sheets keep the canvas above them in view.
 *
 * @param {{ chrome: boolean }} props   chrome = false in preview mode
 */
export function PhoneStudio({ chrome }) {
  const [sheet, setSheet] = useState(null);
  const setInspectorTab = useEditorStore((s) => s.setInspectorTab);
  const { openExport } = useEditorUi();

  const onSelect = (id) => {
    if (id === 'keep') {
      setSheet(null);
      openExport('keepsakes');
      return;
    }
    if (id === 'inspect') setInspectorTab('design');
    if (id === 'layers') setInspectorTab('layers');
    setSheet((open) => (open === id ? null : id));
  };

  const meta = sheet ? SHEETS[sheet] : null;

  return (
    <>
      <main aria-label="Design canvas" data-coach="canvas" className="relative min-h-0 flex-1">
        <DesignCanvas className="absolute inset-0">{chrome ? <FloatingToolbar /> : null}</DesignCanvas>
      </main>
      {chrome ? <PhoneTabBar activeSheet={sheet} onSelect={onSelect} /> : null}
      <Sheet
        open={chrome && sheet !== null}
        onOpenChange={(open) => {
          if (!open) setSheet(null);
        }}
        side="bottom"
        title={meta?.title}
        eyebrow={meta?.eyebrow}
        bodyClassName="p-0"
      >
        <div className="min-h-[55dvh]">
          {sheet === 'library' ? <LibraryPanel variant="sheet" /> : null}
          {sheet === 'inspect' || sheet === 'layers' ? <Inspector className="h-auto" /> : null}
        </div>
      </Sheet>
    </>
  );
}
