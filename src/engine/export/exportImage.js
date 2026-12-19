/*
 * exportImage (ARCHITECTURE §8.8): one PNG for a target, with progress,
 * cancellation and the megapixel guard. Rendering is cooperative: the page
 * keeps painting, progress moves step by step (every region, border band and
 * overlay of every view is a step), and an abort rejects with AppError
 * 'export/aborted' within one ~40 ms slice of work.
 */
import { ARTBOARD } from '@/constants';
import { releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { releaseScratch as releasePatternScratch } from '@/engine/pattern';
import { releaseScratch } from '@/engine/garment';
import { slugify } from '@/utils/ids.js';
import { canvasToBlob } from './blob.js';
import { createProgress } from './progress.js';
import { countTargetSteps, motifExportSize, TARGET_RENDERERS } from './targets.js';
import { artboardExportSize, assertExportSize, validateExportRequest } from './validate.js';

/** Output size known before rendering (trimmed garments can only shrink). */
function plannedSize(req, resolvers) {
  switch (req.target) {
    case 'canvas':
    case 'garment':
      return artboardExportSize(req.viewIds.length, req.scale);
    case 'pattern-tile':
      return { width: req.tilePixels, height: req.tilePixels };
    case 'border':
      return { width: req.borderLength * req.scale, height: Math.max(1, Number(req.style.width) || 1) * req.scale };
    default:
      return motifExportSize(req, resolvers);
  }
}

function fileNameFor(req) {
  const base = slugify(req.project.name || req.garment.name || 'design', 'design');
  const views = req.viewIds?.length === 2 ? 'front-back' : req.viewIds?.[0];
  switch (req.target) {
    case 'canvas':
      return `${base}-${views}-${req.scale}x.png`;
    case 'garment':
      return `${base}-${views}-garment-${req.scale}x.png`;
    case 'pattern-tile':
      return `${base}-${slugify(req.regionId, 'region')}-tile-${req.tilePixels}px.png`;
    case 'border':
      return `${base}-${slugify(req.slotId, 'border')}-${req.scale}x.png`;
    default:
      return `${base}-${slugify(req.instance?.name ?? req.source?.motifId ?? 'motif', 'motif')}.png`;
  }
}

/**
 * Render and encode one export.
 * @param {object} request  { target, project, garment, viewId: 'front'|'back'|'both', scale: 1…4, transparent,
 *   regionId?, layerIndex?, slotId?, instanceId?, tilePixels?, borderLength?, source?, colors?, pixelSize? }
 * @param {{ resolvers: object, onProgress?: Function, signal?: AbortSignal }} options
 *   onProgress({ step, total, label }): step grows by one up to total, which is known from the start
 * @returns {Promise<{ blob: Blob, width: number, height: number, fileName: string }>}
 */
export async function exportImage(request, { resolvers, onProgress, signal } = {}) {
  const req = validateExportRequest(request);
  const progress = createProgress(onProgress, signal, countTargetSteps(req));
  progress.advance('Checking the export');
  const planned = plannedSize(req, resolvers);
  assertExportSize(planned.width, planned.height);
  let canvas = null;
  try {
    canvas = await TARGET_RENDERERS[req.target](req, { resolvers, progress });
    assertExportSize(canvas.width, canvas.height);
    await progress.step('Saving the PNG');
    const blob = await canvasToBlob(canvas, 'image/png');
    progress.check();
    return { blob, width: canvas.width, height: canvas.height, fileName: fileNameFor(req) };
  } finally {
    // The output canvas is this export's own: free its pixels now rather than at garbage collection.
    if (canvas) releaseCanvas(canvas);
    // Large exports grow the scratch pools; hand that memory back.
    if (planned.width * planned.height > ARTBOARD.width * ARTBOARD.height * 2) {
      releaseScratch();
      releasePatternScratch();
    }
  }
}
