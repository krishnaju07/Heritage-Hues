import { useCallback } from 'react';
import { getGarment } from '@/assets/garments';
import { downloadBlob, exportImage, exportPresentation } from '@/engine/export';
import { projectRepo } from '@/services';
import { throwIfAborted } from '../lib/abort.js';
import {
  buildExportRequest,
  buildPresentationRequest,
  getTargetAvailability,
  normalizeDesignOptions,
  previewScaleFor,
} from '../lib/designRequests.js';
import { toFileName } from '../lib/fileNames.js';
import { loadPresentationLooks, lookSheetMeta, presentationCollection } from '../lib/presentationLooks.js';
import { formatPixelSize } from '../lib/sizes.js';
import { yieldToBrowser } from '../lib/scheduling.js';
import { createZip } from '../lib/zip.js';

/** Small, quick versions of an export for the preview plate and the target thumbnails. */
const PREVIEW = Object.freeze({ scale: 1, tilePixels: 512, motifPixels: 512 });
const THUMB = Object.freeze({ scale: 1, tilePixels: 256, motifPixels: 256, borderLength: 600 });

/**
 * Design-file rendering and downloads for the Design files tab, built on engine/export.
 * @param {object} context  export context
 * @param {object} options  normalised design-file options
 * @param {string} fileBase sanitised file base name
 */
export function useDesignEngine(context, options, fileBase) {
  const looksFor = useCallback(
    (collection, signal) =>
      loadPresentationLooks({
        collection,
        currentProject: context.project,
        loadProject: (id) => projectRepo.get(id),
        getGarment,
        signal,
      }),
    [context.project],
  );

  /** Render one target quickly (preview or thumbnail sizes). */
  const renderQuick = useCallback(
    async (target, overrides, signal) => {
      const quick = normalizeDesignOptions({ ...options, target, ...overrides }, context);
      if (target === 'presentation') {
        // Preview this look's sheet only, numbered as it will be in its collection.
        const position = Math.max(0, context.collection?.projectIds.indexOf(context.project.id) ?? 0);
        const looks = (await looksFor(null, signal)).map((look) => ({ ...look, meta: lookSheetMeta(look.project, position) }));
        const collection = presentationCollection(context.collection?.raw ?? null, context.project);
        const sheets = await exportPresentation({ ...buildPresentationRequest(quick, { collection, looks }), resolvers: context.resolvers, signal });
        return sheets[sheets.length - 1];
      }
      return exportImage(buildExportRequest(quick, context), { resolvers: context.resolvers, signal });
    },
    [context, options, looksFor],
  );

  const renderPreview = useCallback(
    ({ signal }) =>
      renderQuick(
        options.target,
        {
          ...PREVIEW,
          scale: previewScaleFor(options, context),
          tilePixels: Math.min(options.tilePixels, PREVIEW.tilePixels),
          motifPixels: Math.min(options.motifPixels, PREVIEW.motifPixels),
        },
        signal,
      ),
    [renderQuick, options, context],
  );

  /** Thumbnail for the target list; none for unavailable targets or the presentation (drawn as a miniature). */
  const renderTargetThumb = useCallback(
    (target, { signal }) => {
      if (target === 'presentation' || !getTargetAvailability(context)[target]?.available) return null;
      return renderQuick(target, { ...THUMB, viewId: context.editorView, transparent: false }, signal);
    },
    [renderQuick, context],
  );

  /** Export with the chosen options and download: one PNG, or a ZIP for multi-sheet presentations. */
  const exportCurrent = useCallback(
    async ({ signal, onProgress }) => {
      if (options.target !== 'presentation') {
        const result = await exportImage(buildExportRequest(options, context), { resolvers: context.resolvers, onProgress, signal });
        throwIfAborted(signal);
        const fileName = toFileName(fileBase, 'png');
        downloadBlob(result.blob, fileName);
        return { fileName, detail: formatPixelSize(result.width, result.height) };
      }
      onProgress({ step: 0, total: 1, label: 'Gathering the looks' });
      await yieldToBrowser();
      const filed = context.collection?.raw ?? null;
      const looks = await looksFor(filed, signal);
      const sheets = await exportPresentation({
        ...buildPresentationRequest(options, { collection: presentationCollection(filed, context.project), looks }),
        resolvers: context.resolvers,
        onProgress,
        signal,
      });
      throwIfAborted(signal);
      // An unfiled design is presented by its own look sheet; the cover (first) is for collections.
      if (!filed) {
        const fileName = toFileName(fileBase, 'png');
        downloadBlob(sheets[sheets.length - 1].blob, fileName);
        return { fileName, detail: '1 sheet' };
      }
      const zip = await createZip(sheets.map((sheet, index) => ({ name: sheet.fileName ?? `sheet-${index + 1}.png`, blob: sheet.blob })));
      const fileName = toFileName(fileBase, 'zip');
      downloadBlob(zip, fileName);
      return { fileName, detail: `${sheets.length} sheets` };
    },
    [context, options, fileBase, looksFor],
  );

  return { renderPreview, renderTargetThumb, exportCurrent };
}
