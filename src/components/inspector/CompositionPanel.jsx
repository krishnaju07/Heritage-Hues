import { Eye, EyeOff, Lock, Trash2, Unlock } from 'lucide-react';
import { Button } from '@/components/common';
import { getMotifsByIds } from '@/model';
import { useInspectorActions } from './hooks/useInspectorActions.js';
import { useInspectorContext } from './hooks/useInspectorContext.js';
import { LayersPanel } from './layers/LayersPanel.jsx';
import { MotifArrangeSection } from './motifs/MotifArrangeSection.jsx';

/**
 * Composition (the frame studio's fifth building block): arrange tools for the
 * selected motifs (order, align, distribute, group, lock, hide, delete) above
 * the layers list of the frame (placed motifs, pieces and borders).
 */
export function CompositionPanel() {
  const ctx = useInspectorContext();
  const actions = useInspectorActions(ctx);
  if (!ctx.project || !ctx.garment) return null;
  const { view, selection } = ctx;
  const motifs = selection.type === 'motifs' ? getMotifsByIds(ctx.project, view, selection.ids) : [];
  const ids = motifs.map((m) => m.id);
  const locked = motifs.length > 0 && motifs.every((m) => m.locked);
  const hidden = motifs.length > 0 && motifs.every((m) => !m.visible);

  return (
    <div className="grid grid-cols-1 content-start">
      {motifs.length > 0 ? (
        <>
          <MotifArrangeSection
            key={ids.join(',')}
            view={view}
            motifs={motifs}
            garmentBounds={ctx.garmentBounds}
            actions={actions}
          />
          <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-4 pb-4">
            <Button
              variant="secondary"
              size="sm"
              icon={locked ? Unlock : Lock}
              onClick={() => actions.updateMotifs(view, ids, { locked: !locked })}
            >
              {locked ? 'Unlock' : 'Lock'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={hidden ? Eye : EyeOff}
              onClick={() => actions.updateMotifs(view, ids, { visible: hidden })}
            >
              {hidden ? 'Show' : 'Hide'}
            </Button>
            <Button variant="danger" size="sm" icon={Trash2} onClick={() => actions.removeMotifs(view, ids)}>
              Delete
            </Button>
          </div>
        </>
      ) : (
        <p className="px-4 pb-3 text-label text-ink-muted">
          Select motifs on the frame or in the list to order, align, group, lock, hide or delete them.
        </p>
      )}
      <LayersPanel ctx={ctx} actions={actions} />
    </div>
  );
}
