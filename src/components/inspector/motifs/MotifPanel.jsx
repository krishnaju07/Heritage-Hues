import { BookmarkPlus, Eye, EyeOff, Lock, Trash2, Unlock } from 'lucide-react';
import { Button, IconButton } from '@/components/common';
import { getMotifsByIds } from '@/model';
import { PanelHeader } from '../PanelHeader.jsx';
import { getSourceName } from '../lib/sources.js';
import { MotifAppearanceSection } from './MotifAppearanceSection.jsx';
import { MotifArrangeSection } from './MotifArrangeSection.jsx';
import { MotifGeometrySection } from './MotifGeometrySection.jsx';

/**
 * Inspector for one or more placed motifs: position and size, appearance,
 * arrangement, lock / visibility, save to the personal library and delete.
 * @param {{ ids: string[], ctx: object, actions: object, gesture: object }} props
 */
export function MotifPanel({ ids, ctx, actions, gesture }) {
  const { view } = ctx;
  const motifs = getMotifsByIds(ctx.project, view, ids);
  if (motifs.length === 0) return null;

  const single = motifs.length === 1 ? motifs[0] : null;
  const allIds = motifs.map((m) => m.id);
  const locked = motifs.every((m) => m.locked);
  const hidden = motifs.every((m) => !m.visible);
  const title = single ? single.name || getSourceName(single.source, ctx.lookups) : `${motifs.length} motifs`;

  return (
    <div className="grid grid-cols-1 content-start">
      <PanelHeader
        eyebrow={single ? `Motif · ${view} view` : `Selection · ${view} view`}
        title={title}
        actions={
          <>
            <IconButton
              icon={locked ? Lock : Unlock}
              size="sm"
              label={locked ? 'Unlock' : 'Lock'}
              shortcut="mod+l"
              active={locked}
              onClick={() => actions.updateMotifs(view, allIds, { locked: !locked })}
            />
            <IconButton
              icon={hidden ? EyeOff : Eye}
              size="sm"
              label={hidden ? 'Show' : 'Hide'}
              onClick={() => actions.updateMotifs(view, allIds, { visible: hidden })}
            />
          </>
        }
      />
      <MotifGeometrySection view={view} motifs={motifs} actions={actions} gesture={gesture} />
      <MotifAppearanceSection view={view} motifs={motifs} ctx={ctx} actions={actions} gesture={gesture} />
      <MotifArrangeSection view={view} motifs={motifs} garmentBounds={ctx.garmentBounds} actions={actions} />
      <div className="flex items-center gap-2 border-t border-line px-4 py-4">
        {single ? (
          <Button variant="secondary" size="sm" icon={BookmarkPlus} className="flex-1" onClick={() => actions.saveMotifToLibrary(single, title)}>
            Save to my motifs
          </Button>
        ) : (
          <span className="flex-1 text-label text-ink-subtle">Changes apply to all {motifs.length}.</span>
        )}
        <IconButton
          icon={Trash2}
          variant="danger"
          size="sm"
          label={single ? 'Delete motif' : `Delete ${motifs.length} motifs`}
          shortcut="delete"
          onClick={() => actions.removeMotifs(view, allIds)}
        />
      </div>
    </div>
  );
}
