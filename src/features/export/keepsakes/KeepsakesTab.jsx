import { Download, PackageOpen } from 'lucide-react';
import { Button } from '@/components/common';
import { ExportFooter } from '../components/ExportFooter.jsx';
import { ExportLayout } from '../components/ExportLayout.jsx';
import { OptionSection } from '../components/OptionSection.jsx';
import { PreviewStage } from '../components/PreviewStage.jsx';
import { useKeepsakeEngine } from '../hooks/useKeepsakeEngine.js';
import { usePreviewRender } from '../hooks/usePreviewRender.js';
import { useRenderedThumbnails } from '../hooks/useRenderedThumbnails.js';
import {
  formatAspect,
  formatSizeLabel,
  getKeepsakeTiers,
  groundChoicesFor,
  isPrintTierEnabled,
  keepsakeText,
  templateFeatures,
  templatesForFormat,
} from '../lib/keepsakeRequests.js';
import { formatBytes, formatPixelSize } from '../lib/sizes.js';
import { FormatPicker } from './FormatPicker.jsx';
import { PersonaliseFields } from './PersonaliseFields.jsx';
import { PrintTierField } from './PrintTierField.jsx';
import { TemplatePicker } from './TemplatePicker.jsx';

/** Everything a keepsake render depends on, as a stable key. */
function renderKey(context, options, extra) {
  return JSON.stringify([context.project.id, context.project.updatedAt, options, extra]);
}

/**
 * Keepsakes tab: choose a format and a design, personalise it, see it large, download it.
 * Free, open downloads; the print-ready tier appears only behind FEATURES.printReadyKeepsakes.
 * @param {{ context: object, state: ReturnType<import('../hooks/useKeepsakeOptions.js').useKeepsakeOptions>,
 *           job: ReturnType<import('../hooks/useExportJob.js').useExportJob> }} props
 */
export function KeepsakesTab({ context, state, job }) {
  const { options, validation, update } = state;
  const format = context.formats.find((entry) => entry.id === options.formatId) ?? null;
  const templates = templatesForFormat(context.templates, format);
  const template = templates.find((entry) => entry.id === options.templateId) ?? null;
  const features = templateFeatures(context.getTemplateLayout(template, format), format);
  const grounds = groundChoicesFor(context, template, format);
  const engine = useKeepsakeEngine(context, options);
  const busy = job.isRunning;

  const previewOptions = { ...options, tier: 'digital' };
  const preview = usePreviewRender(engine.renderPreview, renderKey(context, previewOptions), { enabled: Boolean(format && template) });
  const { templateId: _ignored, ...thumbOptions } = previewOptions;
  const thumbnails = useRenderedThumbnails(
    templates.map((entry) => entry.id),
    engine.renderTemplateThumb,
    renderKey(context, thumbOptions),
    { enabled: Boolean(format) },
  );

  const printOffered = isPrintTierEnabled(context.features) && getKeepsakeTiers(format, context.features).includes('print');
  const isPrint = options.tier === 'print';
  const size = isPrint ? format?.print : format?.digital;
  const title = keepsakeText(options, context.project).title;

  const download = () =>
    job.run(engine.downloadCurrent, {
      startLabel: `Preparing your ${format.name.toLowerCase()}`,
      success: (result) => `Downloaded ${result.files.map((file) => file.fileName).filter(Boolean).join(' and ') || format.name}.`,
    });
  const downloadAll = () =>
    job.run(engine.downloadAllFormats, {
      startLabel: 'Preparing every format',
      success: (result) => `Downloaded ${result.fileName}: ${result.count} keepsakes, ${formatBytes(result.bytes)}.`,
    });

  const aside = (
    <>
      <OptionSection title="Format">
        {(headingId) => (
          <FormatPicker formats={context.formats} value={options.formatId} onChange={(formatId) => update({ formatId })} labelledBy={headingId} disabled={busy} />
        )}
      </OptionSection>
      <OptionSection title="Design">
        {(headingId) => (
          <TemplatePicker
            templates={templates}
            value={options.templateId}
            onChange={(templateId) => update({ templateId })}
            thumbnails={thumbnails}
            aspect={formatAspect(format)}
            labelledBy={headingId}
            disabled={busy}
          />
        )}
      </OptionSection>
      <OptionSection title="Personalise">
        <PersonaliseFields options={options} onChange={update} context={context} features={features} grounds={grounds} disabled={busy} />
      </OptionSection>
      {printOffered && (
        <OptionSection title="Quality">
          <PrintTierField value={options.tier} onChange={(tier) => update({ tier })} format={format} disabled={busy} />
        </OptionSection>
      )}
    </>
  );

  const summary = format && size ? `${format.name} · ${formatPixelSize(size.width, size.height)} · ${isPrint ? 'PNG + PDF' : 'PNG'}` : '';

  return (
    <ExportLayout
      asideLabel="Keepsake choices"
      aside={aside}
      preview={
        <PreviewStage
          preview={preview}
          aspect={formatAspect(format)}
          alt={template && format ? `${template.name} ${format.name.toLowerCase()} keepsake titled “${title}”` : 'Keepsake preview'}
          caption={format ? `${format.name} · ${formatSizeLabel(format)}` : null}
        />
      }
      footer={
        <ExportFooter job={job.state} onCancel={job.cancel} summary={summary} issues={validation.issues}>
          <Button variant="ghost" icon={PackageOpen} onClick={downloadAll} disabled={busy || !validation.ok}>
            <span className="sm:hidden">All formats</span>
            <span className="hidden sm:inline">Download all formats</span>
          </Button>
          <Button variant="primary" icon={Download} onClick={download} loading={busy} disabled={!validation.ok}>
            {isPrint ? 'Download PNG + PDF' : 'Download PNG'}
          </Button>
        </ExportFooter>
      }
    />
  );
}
