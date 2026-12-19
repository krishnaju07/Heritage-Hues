import { ARTBOARD, EXPORT_TARGETS, LIMITS } from '@/constants';
import { clamp, round, toFiniteNumber } from '@/utils';
import { defaultDesignFileBase, sanitizeFileBase } from './fileNames.js';
import { checkPixelBudget } from './sizes.js';

/*
 * Design-file exports (Export Studio → Design files): the option model, its
 * validation, the size estimate shown before exporting and the request handed
 * to exportImage / exportPresentation (docs/ARCHITECTURE.md §8.8).
 */

export const DESIGN_TARGET_IDS = Object.freeze(EXPORT_TARGETS.map((target) => target.id));

/** Views each target can render; the first entry is the fallback. */
export const TARGET_VIEWS = Object.freeze({
  canvas: ['front', 'back', 'both'],
  garment: ['front', 'back'],
});

/** Whether a transparent background is optional, always on, or not applicable. */
export const TARGET_TRANSPARENCY = Object.freeze({
  canvas: 'optional',
  garment: 'always',
  'pattern-tile': 'optional',
  border: 'optional',
  motif: 'always',
  presentation: 'never',
});

/** Targets whose output size is set by the 1×–4× resolution control. */
export const SCALED_TARGETS = Object.freeze(['canvas', 'garment', 'border', 'presentation']);

/**
 * Whether the resolution control applies: the scaled targets, plus motifs placed on the
 * design (exported at their size on the garment × resolution). Library motifs use a pixel size.
 */
export function usesResolution(options) {
  return SCALED_TARGETS.includes(options.target) || (options.target === 'motif' && options.motif?.kind === 'placed');
}

/** Border strip length in garment units (the band's thickness comes from the border style). */
export const BORDER_LENGTH = Object.freeze({ min: 400, max: 3000, step: 50, default: 1200 });

/** Motif export size: the long side in pixels, same bounds as a pattern tile. */
export const MOTIF_PIXELS = LIMITS.tilePixels;

/** Presentation sheets are 1920 × 1080 at 1× (docs/ARCHITECTURE.md §8.8). */
export const PRESENTATION_SHEET = Object.freeze({ width: 1920, height: 1080 });

const stepClamp = (value, limits, fallback = limits.default) =>
  clamp(round(toFiniteNumber(value, fallback), limits.step), limits.min, limits.max);

/**
 * @typedef {object} DesignContext
 * @property {object} project
 * @property {object} garment
 * @property {'front'|'back'} editorView
 * @property {ReturnType<import('./projectOptions.js').listPrintRegions>} regions
 * @property {ReturnType<import('./projectOptions.js').listBorderSlots>} slots
 * @property {ReturnType<import('./projectOptions.js').listPlacedMotifs>} placedMotifs
 * @property {Array<{ id: string, name: string, size?: [number, number] }>} libraryMotifs
 * @property {{ id: string, name: string, lookCount: number } | null} collection
 */

/**
 * Which targets can be exported for this project, with a reason when one cannot.
 * @param {DesignContext} context
 * @returns {Record<string, { available: boolean, reason: string | null }>}
 */
export function getTargetAvailability(context) {
  const yes = { available: true, reason: null };
  const hasMotifs = context.placedMotifs.length > 0 || context.libraryMotifs.length > 0;
  return {
    canvas: yes,
    garment: yes,
    'pattern-tile': context.regions.length
      ? yes
      : { available: false, reason: 'Add a print to a region to export its repeat tile.' },
    border: context.slots.length
      ? yes
      : { available: false, reason: 'Turn on a border to export its artwork.' },
    motif: hasMotifs ? yes : { available: false, reason: 'No motifs to export yet.' },
    presentation: yes,
  };
}

/** Default motif choice: the top-most placed motif, otherwise the first library motif. */
function defaultMotifChoice(context) {
  const placed = context.placedMotifs[0];
  if (placed) return { kind: 'placed', instanceId: placed.id };
  const library = context.libraryMotifs[0];
  return library ? { kind: 'library', motifId: library.id } : null;
}

function normalizeMotifChoice(choice, context) {
  if (choice?.kind === 'placed' && context.placedMotifs.some((m) => m.id === choice.instanceId)) {
    return { kind: 'placed', instanceId: choice.instanceId };
  }
  if (choice?.kind === 'library' && context.libraryMotifs.some((m) => m.id === choice.motifId)) {
    return { kind: 'library', motifId: choice.motifId };
  }
  if (choice?.kind === 'library' && context.libraryMotifs[0]) {
    return { kind: 'library', motifId: context.libraryMotifs[0].id };
  }
  return defaultMotifChoice(context);
}

/**
 * First options when the Design files tab opens.
 * @param {DesignContext} context
 */
export function createDesignOptions(context) {
  return normalizeDesignOptions(
    {
      target: 'canvas',
      viewId: context.editorView ?? 'front',
      scale: LIMITS.exportScale.default,
      transparent: false,
      tilePixels: LIMITS.tilePixels.default,
      borderLength: BORDER_LENGTH.default,
      motifPixels: MOTIF_PIXELS.default,
      fileName: '',
      fileNameTouched: false,
    },
    context,
  );
}

/**
 * Repair any option set (from UI state) into a valid one: unknown targets fall back to the
 * full canvas, numbers are clamped and snapped, references point at things that exist.
 * Returns a new object; never throws.
 * @param {object} options
 * @param {DesignContext} context
 */
export function normalizeDesignOptions(options, context) {
  const availability = getTargetAvailability(context);
  const target =
    DESIGN_TARGET_IDS.includes(options?.target) && availability[options.target].available
      ? options.target
      : 'canvas';
  const views = TARGET_VIEWS[target] ?? ['front', 'back'];
  const fallbackView = views.includes(context.editorView) ? context.editorView : views[0];
  const region = context.regions.find((r) => r.id === options?.regionId) ?? context.regions[0] ?? null;
  const layerIndex = region
    ? clamp(Math.trunc(toFiniteNumber(options?.layerIndex, 0)), 0, region.layers.length - 1)
    : 0;
  const slot = context.slots.find((s) => s.id === options?.slotId) ?? context.slots[0] ?? null;
  const transparency = TARGET_TRANSPARENCY[target];
  return {
    target,
    viewId: views.includes(options?.viewId) ? options.viewId : fallbackView,
    scale: stepClamp(options?.scale, LIMITS.exportScale),
    transparent: transparency === 'always' ? true : transparency === 'never' ? false : options?.transparent === true,
    regionId: region?.id ?? null,
    layerIndex,
    tilePixels: stepClamp(options?.tilePixels, LIMITS.tilePixels),
    slotId: slot?.id ?? null,
    borderLength: stepClamp(options?.borderLength, BORDER_LENGTH),
    motif: normalizeMotifChoice(options?.motif, context),
    motifPixels: stepClamp(options?.motifPixels, MOTIF_PIXELS),
    fileName: typeof options?.fileName === 'string' ? options.fileName.slice(0, 120) : '',
    fileNameTouched: options?.fileNameTouched === true,
  };
}

/** Long side, in pixels, a preview render should reach to stay crisp on the preview plate. */
export const PREVIEW_LONG_SIDE = 640;

/**
 * Resolution for the on-screen preview. 1× everywhere except motifs placed on the design,
 * which are small in garment units and are rendered larger so the preview stays sharp.
 */
export function previewScaleFor(options, context) {
  if (options.target !== 'motif' || options.motif?.kind !== 'placed') return 1;
  const placed = context.placedMotifs.find((m) => m.id === options.motif.instanceId);
  if (!placed) return 1;
  const long = Math.max(placed.width, placed.height);
  return clamp(Math.ceil(PREVIEW_LONG_SIDE / long), LIMITS.exportScale.min, LIMITS.exportScale.max);
}

/** The selected motif's display name and width/height ratio. */
export function describeMotifChoice(choice, context) {
  if (choice?.kind === 'placed') {
    const placed = context.placedMotifs.find((m) => m.id === choice.instanceId);
    if (placed) return { name: placed.label.split(' · ')[0], aspect: placed.aspect || 1 };
  }
  if (choice?.kind === 'library') {
    const motif = context.libraryMotifs.find((m) => m.id === choice.motifId);
    if (motif) {
      const [w, h] = motif.size ?? [1, 1];
      return { name: motif.name, aspect: h > 0 ? w / h : 1 };
    }
  }
  return { name: 'motif', aspect: 1 };
}

/**
 * Pixel size of what will be exported, before exporting.
 * `approximate` marks sizes the engine settles at render time (trimmed garments, tiles whose
 * proportion follows the repeat). `count` is the number of files (presentation sheets).
 * @returns {{ width: number, height: number, count: number, approximate: boolean, upTo: boolean }}
 */
export function estimateDesignOutput(options, context) {
  const s = options.scale;
  switch (options.target) {
    case 'canvas': {
      const views = options.viewId === 'both' ? 2 : 1;
      return { width: ARTBOARD.width * s * views, height: ARTBOARD.height * s, count: 1, approximate: views > 1, upTo: false };
    }
    case 'garment':
      return { width: ARTBOARD.width * s, height: ARTBOARD.height * s, count: 1, approximate: false, upTo: true };
    case 'pattern-tile':
      return { width: options.tilePixels, height: options.tilePixels, count: 1, approximate: true, upTo: false };
    case 'border': {
      const slot = context.slots.find((entry) => entry.id === options.slotId);
      const band = slot?.width ?? LIMITS.borderWidth.default;
      return { width: options.borderLength * s, height: band * s, count: 1, approximate: false, upTo: false };
    }
    case 'motif': {
      const placed = options.motif?.kind === 'placed' ? context.placedMotifs.find((m) => m.id === options.motif.instanceId) : null;
      if (placed) {
        return { width: Math.round(placed.width * s), height: Math.round(placed.height * s), count: 1, approximate: false, upTo: false };
      }
      const { aspect } = describeMotifChoice(options.motif, context);
      const long = options.motifPixels;
      const width = aspect >= 1 ? long : Math.round(long * aspect);
      const height = aspect >= 1 ? Math.round(long / aspect) : long;
      return { width, height, count: 1, approximate: false, upTo: false };
    }
    case 'presentation': {
      const looks = context.collection ? Math.max(1, context.collection.lookCount) : 1;
      const count = context.collection ? looks + 1 : 1;
      return { width: PRESENTATION_SHEET.width * s, height: PRESENTATION_SHEET.height * s, count, approximate: false, upTo: false };
    }
    default:
      return { width: 0, height: 0, count: 0, approximate: false, upTo: false };
  }
}

/** Label of the region / slot used in file names and captions. */
function labelOf(list, id) {
  return list.find((entry) => entry.id === id)?.label ?? '';
}

/** The file base name to use: what the person typed (sanitised) or the generated default. */
export function resolveDesignFileBase(options, context) {
  const fallback = defaultDesignFileBase({
    projectName: context.project?.name,
    target: options.target,
    viewId: options.viewId,
    scale: options.scale,
    regionLabel: labelOf(context.regions, options.regionId),
    slotLabel: labelOf(context.slots, options.slotId),
    motifName: describeMotifChoice(options.motif, context).name,
    pixels: options.target === 'motif' ? (options.motif?.kind === 'placed' ? null : options.motifPixels) : options.tilePixels,
    collectionName: context.collection?.name,
  });
  return options.fileNameTouched && options.fileName.trim()
    ? sanitizeFileBase(options.fileName, fallback)
    : fallback;
}

/**
 * Validate options against the project: target availability, missing references and the
 * pixel budget. The primary action is disabled while `ok` is false.
 * @returns {{ ok: boolean, issues: Array<{ field: string, message: string }> }}
 */
export function validateDesignOptions(options, context) {
  const issues = [];
  const availability = getTargetAvailability(context)[options.target];
  if (!availability?.available) issues.push({ field: 'target', message: availability?.reason ?? 'Choose what to export.' });
  if (options.target === 'pattern-tile' && !options.regionId) issues.push({ field: 'regionId', message: 'Choose a region with a print.' });
  if (options.target === 'border' && !options.slotId) issues.push({ field: 'slotId', message: 'Choose a border.' });
  if (options.target === 'motif' && !options.motif) issues.push({ field: 'motif', message: 'Choose a motif.' });
  const budget = checkPixelBudget(estimateDesignOutput(options, context));
  if (budget) issues.push({ field: 'size', message: budget.message });
  return { ok: issues.length === 0, issues };
}

/**
 * Request for exportImage (single-image targets). Throws TypeError for the presentation
 * target, which goes through buildPresentationRequest.
 * @param {object} options  normalised options
 * @param {DesignContext} context
 */
export function buildExportRequest(options, context) {
  if (options.target === 'presentation') throw new TypeError('Use buildPresentationRequest for presentations.');
  const request = {
    target: options.target,
    project: context.project,
    garment: context.garment,
    viewId: options.viewId,
    scale: options.scale,
    transparent: options.transparent,
  };
  if (options.target === 'pattern-tile') {
    Object.assign(request, { regionId: options.regionId, layerIndex: options.layerIndex, tilePixels: options.tilePixels });
  }
  if (options.target === 'border') {
    Object.assign(request, { slotId: options.slotId, borderLength: options.borderLength });
  }
  if (options.target === 'motif') {
    const placed = options.motif?.kind === 'placed' ? context.placedMotifs.find((m) => m.id === options.motif.instanceId) : null;
    if (placed) {
      Object.assign(request, { viewId: placed.viewId, instanceId: placed.id });
    } else {
      Object.assign(request, {
        source: { kind: 'motif', motifId: options.motif?.motifId },
        colors: {},
        pixelSize: options.motifPixels,
      });
    }
  }
  return request;
}

/**
 * Arguments for exportPresentation: every look of the project's collection (in collection
 * order), or just this look when the project is not in a collection.
 * @param {object} options
 * @param {{ collection: object | null, looks: Array<{ project: object, garment: object, meta: object }> }} input
 */
export function buildPresentationRequest(options, { collection, looks }) {
  return { collection: collection ?? null, looks, scale: options.scale };
}
