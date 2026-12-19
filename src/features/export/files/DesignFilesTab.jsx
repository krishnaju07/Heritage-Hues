import { FileDown } from 'lucide-react';
import { ARTBOARD, EXPORT_TARGETS } from '@/constants';
import { Button } from '@/components/common';
import { ExportFooter } from '../components/ExportFooter.jsx';
import { ExportLayout } from '../components/ExportLayout.jsx';
import { OptionSection } from '../components/OptionSection.jsx';
import { PreviewStage } from '../components/PreviewStage.jsx';
import { useDesignEngine } from '../hooks/useDesignEngine.js';
import { usePreviewRender } from '../hooks/usePreviewRender.js';
import { useRenderedThumbnails } from '../hooks/useRenderedThumbnails.js';
import {
  getTargetAvailability,
  PRESENTATION_SHEET,
  resolveDesignFileBase,
  TARGET_TRANSPARENCY,
  usesResolution,
} from '../lib/designRequests.js';
import { formatMegapixels, formatPixelSize, SLOW_EXPORT_PIXELS } from '../lib/sizes.js';
import { FileNameField } from './FileNameField.jsx';
import { ResolutionField } from './ResolutionField.jsx';
import { TargetOptions } from './TargetOptions.jsx';
import { TargetPicker } from './TargetPicker.jsx';

const TARGET_IDS = EXPORT_TARGETS.map((target) => target.id);

/** "2400 × 3000 px", "up to 2400 × 3000 px", "5 sheets · 1920 × 1080 px", with MP when large. */
function describeEstimate(estimate) {
  const size = formatPixelSize(estimate.width, estimate.height);
  const prefix = estimate.upTo ? 'up to ' : estimate.approximate ? 'about ' : '';
  const count = estimate.count > 1 ? `${estimate.count} sheets · ` : '';
  const pixels = estimate.width * estimate.height;
  return `${count}${prefix}${size}${pixels >= SLOW_EXPORT_PIXELS ? ` (${formatMegapixels(pixels)})` : ''}`;
}

/** Line under the preview: what is shown, and the output size. */
function previewCaption(options, context, target, estimate) {
  if (options.target === 'pattern-tile') return 'Shown repeated 3 × 3; the dashed square is one tile.';
  if (options.target === 'presentation' && context.collection) {
    const position = context.collection.projectIds.indexOf(context.project.id) + 1;
    return `This look's sheet (look ${String(Math.max(1, position)).padStart(2, '0')}) · ${describeEstimate(estimate)}`;
  }
  return `${target.label} · ${describeEstimate(estimate)}`;
}

/** Aspect of the preview plate for a target, before the first render lands. */
function previewAspect(options, estimate, preview) {
  if (preview.width > 0 && preview.height > 0) return preview.width / preview.height;
  if (options.target === 'presentation') return PRESENTATION_SHEET.width / PRESENTATION_SHEET.height;
  if (options.target === 'pattern-tile') return 1;
  if (options.target === 'canvas' || options.target === 'garment') return estimate.width / estimate.height || ARTBOARD.width / ARTBOARD.height;
  return estimate.width / estimate.height || 1;
}

/**
 * Design files tab: professional outputs (full canvas, trimmed garment, pattern tile, border
 * artwork, single motif, collection presentation) with view, resolution, transparency and
 * file name, a large preview and a determinate progress bar with Cancel.
 * @param {{ context: object, state: ReturnType<import('../hooks/useDesignFileOptions.js').useDesignFileOptions>,
 *           job: ReturnType<import('../hooks/useExportJob.js').useExportJob> }} props
 */
export function DesignFilesTab({ context, state, job }) {
  const { options, validation, estimate, fileBase, update, setFileName } = state;
  const engine = useDesignEngine(context, options, fileBase);
  const busy = job.isRunning;
  const availability = getTargetAvailability(context);
  const target = EXPORT_TARGETS.find((entry) => entry.id === options.target);
  const isZip = options.target === 'presentation' && estimate.count > 1;
  const extension = isZip ? 'zip' : 'png';

  const { fileName: _name, fileNameTouched: _touched, scale: _scale, ...previewOptions } = options;
  const preview = usePreviewRender(engine.renderPreview, JSON.stringify([context.project.updatedAt, previewOptions]), { delay: 280 });
  const thumbnails = useRenderedThumbnails(TARGET_IDS, engine.renderTargetThumb, JSON.stringify([context.project.updatedAt, context.editorView]), {
    delay: 700,
  });

  const exportNow = () =>
    job.run(engine.exportCurrent, {
      startLabel: `Exporting ${target.label.toLowerCase()}`,
      success: (result) => `Downloaded ${result.fileName} (${result.detail}).`,
    });

  const generatedName = resolveDesignFileBase({ ...options, fileNameTouched: false }, context);

  const aside = (
    <>
      <OptionSection title="Export">
        {(headingId) => (
          <TargetPicker
            value={options.target}
            onChange={(next) => update({ target: next })}
            availability={availability}
            thumbnails={thumbnails}
            labelledBy={headingId}
            disabled={busy}
          />
        )}
      </OptionSection>
      <OptionSection title="Options">
        <TargetOptions options={options} context={context} onChange={update} disabled={busy} />
      </OptionSection>
      <OptionSection title="Output">
        <div className="grid gap-4">
          {usesResolution(options) && (
            <ResolutionField value={options.scale} onChange={(scale) => update({ scale })} sizeLabel={describeEstimate(estimate)} disabled={busy} />
          )}
          <FileNameField
            value={options.fileName}
            placeholder={generatedName}
            resolved={fileBase}
            extension={extension}
            onChange={setFileName}
            disabled={busy}
          />
        </div>
      </OptionSection>
    </>
  );

  const transparent = options.transparent && TARGET_TRANSPARENCY[options.target] !== 'never';
  const large = estimate.width * estimate.height * Math.max(1, estimate.count) >= SLOW_EXPORT_PIXELS;
  const summary = `${describeEstimate(estimate)} · ${extension.toUpperCase()}${large ? ' · large file, this can take up to half a minute' : ''}`;
  return (
    <ExportLayout
      asideLabel="Design file choices"
      aside={aside}
      preview={
        <PreviewStage
          preview={preview}
          aspect={previewAspect(options, estimate, preview)}
          transparent={transparent}
          mode={options.target === 'pattern-tile' ? 'tile' : 'image'}
          alt={`${target.label} preview of ${context.project.name}`}
          caption={previewCaption(options, context, target, estimate)}
        />
      }
      footer={
        <ExportFooter job={job.state} onCancel={job.cancel} summary={summary} issues={validation.issues}>
          <Button variant="primary" icon={FileDown} onClick={exportNow} loading={busy} disabled={!validation.ok}>
            {isZip ? `Export ${estimate.count} sheets` : 'Export PNG'}
          </Button>
        </ExportFooter>
      }
    />
  );
}
