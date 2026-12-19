import { useCallback } from 'react';
import { downloadBlob } from '@/engine/export';
import { exportKeepsake, renderKeepsakePreview } from '@/engine/keepsake';
import { throwIfAborted } from '../lib/abort.js';
import { keepsakePackFileBase, toFileName } from '../lib/fileNames.js';
import { buildKeepsakeRequest } from '../lib/keepsakeRequests.js';
import { yieldToBrowser } from '../lib/scheduling.js';
import { createZip } from '../lib/zip.js';

/** Engine request without the UI-only file name hint. */
function engineRequest(options, context, overrides) {
  const { fileBase, ...request } = buildKeepsakeRequest(options, context, overrides);
  return { request, fileBase };
}

/** Preview width in pixels for the large plate and for template thumbnails. */
export const KEEPSAKE_PREVIEW_WIDTH = 720;
export const KEEPSAKE_THUMB_WIDTH = 200;

/**
 * Keepsake rendering and downloads for the Keepsakes tab, built on engine/keepsake.
 * @param {object} context  export context
 * @param {object} options  normalised keepsake options
 */
export function useKeepsakeEngine(context, options) {
  /** Live preview of the current choices (screen tier). */
  const renderPreview = useCallback(
    ({ signal }, overrides = {}, width = KEEPSAKE_PREVIEW_WIDTH) =>
      renderKeepsakePreview(engineRequest(options, context, { tier: 'digital', ...overrides }).request, {
        width,
        resolvers: context.resolvers,
        signal,
      }),
    [context, options],
  );

  /** Thumbnail of one template in the current format. */
  const renderTemplateThumb = useCallback(
    (templateId, { signal }) =>
      renderKeepsakePreview(engineRequest({ ...options, templateId }, context, { tier: 'digital' }).request, {
        width: KEEPSAKE_THUMB_WIDTH,
        resolvers: context.resolvers,
        signal,
      }),
    [context, options],
  );

  /** Export the chosen format and hand the file(s) to the browser. */
  const downloadCurrent = useCallback(
    async ({ signal, onProgress }) => {
      const { request, fileBase } = engineRequest(options, context);
      const result = await exportKeepsake(request, { resolvers: context.resolvers, signal, onProgress });
      throwIfAborted(signal);
      const files = [{ blob: result.blob, fileName: result.fileName ?? toFileName(fileBase, 'png') }];
      if (result.pdf) files.push({ blob: result.pdf, fileName: result.pdfFileName ?? toFileName(fileBase, 'pdf') });
      for (const file of files) downloadBlob(file.blob, file.fileName);
      return { files, width: result.width, height: result.height };
    },
    [context, options],
  );

  /** Export every format with the same design and personal text, as one ZIP. */
  const downloadAllFormats = useCallback(
    async ({ signal, onProgress }) => {
      const files = [];
      const total = context.formats.length + 1;
      for (const [index, format] of context.formats.entries()) {
        throwIfAborted(signal);
        onProgress({ step: index, total, label: `Rendering ${format.name} (${index + 1} of ${context.formats.length})` });
        // Between formats the bar repaints and Cancel can be pressed.
        await yieldToBrowser();
        throwIfAborted(signal);
        const { request, fileBase } = engineRequest(options, context, { formatId: format.id, tier: 'digital' });
        const result = await exportKeepsake(request, { resolvers: context.resolvers, signal });
        files.push({ name: result.fileName ?? toFileName(fileBase, 'png'), blob: result.blob });
      }
      throwIfAborted(signal);
      onProgress({ step: total - 1, total, label: 'Packing the files' });
      await yieldToBrowser();
      const zip = await createZip(files);
      const fileName = toFileName(keepsakePackFileBase(context.project.name), 'zip');
      downloadBlob(zip, fileName);
      return { fileName, count: files.length, bytes: zip.size };
    },
    [context, options],
  );

  return { renderPreview, renderTemplateThumb, downloadCurrent, downloadAllFormats };
}
