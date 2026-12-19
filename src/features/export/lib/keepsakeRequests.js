import { FEATURES } from '@/config/brand.js';
import { sanitizeText } from '@/utils';
import { defaultKeepsakeFileBase } from './fileNames.js';
import { formatPhysicalSize, formatPixelSize } from './sizes.js';

/*
 * Keepsakes (Export Studio → Keepsakes): option model, validation, tier gating and the
 * request handed to the keepsake engine (docs/ARCHITECTURE.md §8.9).
 */

export const KEEPSAKE_TEXT_LIMITS = Object.freeze({ title: 60, designer: 48 });

/**
 * Tiers that may be offered for a format. The print-ready tier exists only when the
 * launch switch FEATURES.printReadyKeepsakes is on and the format has a print size.
 * @param {object} [format]
 * @param {{ printReadyKeepsakes?: boolean }} [features]
 * @returns {Array<'digital'|'print'>}
 */
export function getKeepsakeTiers(format, features = FEATURES) {
  const tiers = ['digital'];
  if (features?.printReadyKeepsakes === true && format?.print?.width > 0 && format?.print?.height > 0) {
    tiers.push('print');
  }
  return tiers;
}

/** Whether any print-ready control may appear at all (false for launch). */
export function isPrintTierEnabled(features = FEATURES) {
  return features?.printReadyKeepsakes === true;
}

/** Width/height ratio of a format, from its digital pixel size (same proportion as print). */
export function formatAspect(format) {
  const { width, height } = format?.digital ?? {};
  if (width > 0 && height > 0) return width / height;
  if (format?.widthMm > 0 && format?.heightMm > 0) return format.widthMm / format.heightMm;
  return 1;
}

/**
 * Size line under a format name: the format's own label when it has one, otherwise the
 * physical size for print formats ("2 × 6 in", "148 × 210 mm") or pixels for screen formats.
 */
export function formatSizeLabel(format) {
  if (typeof format?.sizeLabel === 'string' && format.sizeLabel) return format.sizeLabel;
  return formatShortSize(format);
}

/** Compact size for format cards: "2 × 6 in", "148 × 210 mm", "1080 × 1350 px". */
export function formatShortSize(format) {
  if (format?.kind === 'print' && format.widthMm > 0 && format.heightMm > 0) {
    return formatPhysicalSize(format.widthMm, format.heightMm);
  }
  const { width, height } = format?.digital ?? {};
  return width && height ? formatPixelSize(width, height) : '';
}

/** Templates that can compose the given format (a template may list format ids or kinds). */
export function templatesForFormat(templates, format) {
  if (!format) return [];
  return (templates ?? []).filter((template) => {
    const allowed = template.formats ?? template.formatIds;
    return !Array.isArray(allowed) || allowed.includes(format.id) || allowed.includes(format.kind);
  });
}

/**
 * @typedef {object} KeepsakeContext
 * @property {object} project
 * @property {object} garment
 * @property {'front'|'back'} editorView
 * @property {object[]} formats       KEEPSAKE_FORMATS
 * @property {object[]} templates     keepsake templates
 * @property {ReturnType<import('./projectOptions.js').listPrintRegions>} regions
 * @property {ReturnType<import('./projectOptions.js').listBorderSlots>} slots
 * @property {(template: object, format: object) => string[]} [getGroundChoices]  grounds worth offering (paper, charcoal…)
 * @property {{ printReadyKeepsakes?: boolean }} [features]
 */

/** Ground choices for a template on a format ([] when the layout ignores the choice). */
export function groundChoicesFor(context, template, format) {
  if (!template || !format || typeof context.getGroundChoices !== 'function') return [];
  return context.getGroundChoices(template, format) ?? [];
}

/** First options when the Keepsakes tab opens: the first format and template, the project name as title. */
export function createKeepsakeOptions(context) {
  return normalizeKeepsakeOptions(
    {
      formatId: context.formats[0]?.id,
      templateId: null,
      groundId: null,
      title: context.project?.name ?? '',
      designer: '',
      viewId: context.editorView,
      regionId: undefined,
      slotId: undefined,
      tasselHole: true,
      tier: 'digital',
    },
    context,
  );
}

/**
 * Repair an option set into a valid one: known format, a template that fits it, a known view,
 * a featured print and border that exist (the engine picks one itself when there is none),
 * an offered ground and an allowed tier.
 * Text is kept as typed (capped) so editing feels natural; it is sanitised in the request.
 * @param {object} options
 * @param {KeepsakeContext} context
 */
export function normalizeKeepsakeOptions(options, context) {
  const format = context.formats.find((f) => f.id === options?.formatId) ?? context.formats[0] ?? null;
  const templates = templatesForFormat(context.templates, format);
  const template = templates.find((t) => t.id === options?.templateId) ?? templates[0] ?? null;
  const viewId = ['front', 'back'].includes(options?.viewId) ? options.viewId : 'front';
  // A keepsake swatch is a tile of the region's print, so any region with a print can be
  // featured whatever the view; with none, the engine falls back to a plain dyed field.
  const regionId = (context.regions.find((r) => r.id === options?.regionId) ?? context.regions[0])?.id ?? null;
  const slotId = (context.slots.find((s) => s.id === options?.slotId) ?? context.slots[0])?.id ?? null;
  const tiers = getKeepsakeTiers(format, context.features);
  const grounds = groundChoicesFor(context, template, format);
  return {
    formatId: format?.id ?? null,
    templateId: template?.id ?? null,
    groundId: grounds.includes(options?.groundId) ? options.groundId : (grounds[0] ?? null),
    title: typeof options?.title === 'string' ? options.title.slice(0, KEEPSAKE_TEXT_LIMITS.title) : '',
    designer: typeof options?.designer === 'string' ? options.designer.slice(0, KEEPSAKE_TEXT_LIMITS.designer) : '',
    viewId,
    regionId,
    slotId,
    tasselHole: options?.tasselHole !== false,
    tier: tiers.includes(options?.tier) ? options.tier : 'digital',
  };
}

/** Formats with a punched hole for a tassel (the bookmark) let people leave it out. */
export function hasTasselHole(format) {
  return format?.features?.tasselHole === true;
}

/**
 * What a template layout actually draws, so the Personalise section only offers controls
 * that change the keepsake (no view picker on a print-only design, for example).
 * @param {Array<{ type: string, view?: string }> | null} layout  template slots for the format's shape
 * @param {object|null} format
 * @returns {{ title: boolean, line: boolean, view: boolean, print: boolean, border: boolean, tasselHole: boolean }}
 */
export function templateFeatures(layout, format) {
  const slots = Array.isArray(layout) ? layout : [];
  const has = (predicate) => slots.some(predicate);
  return {
    title: has((slot) => slot.type === 'title'),
    line: has((slot) => slot.type === 'line'),
    view: has((slot) => slot.type === 'garmentPlate' && (slot.view ?? 'option') === 'option'),
    print: has((slot) => slot.type === 'printField'),
    border: has((slot) => slot.type === 'borderBand' || slot.type === 'frame'),
    tasselHole: hasTasselHole(format) && has((slot) => slot.type === 'tasselHole'),
  };
}

/**
 * The text printed on the keepsake, sanitised: the title (falling back to the project name)
 * and the personal line "Designed by …" (empty when no name was given).
 */
export function keepsakeText(options, project) {
  const title = sanitizeText(options.title, KEEPSAKE_TEXT_LIMITS.title) || sanitizeText(project?.name, KEEPSAKE_TEXT_LIMITS.title);
  const designer = sanitizeText(options.designer, KEEPSAKE_TEXT_LIMITS.designer);
  return { title, line: designer ? `Designed by ${designer}` : '' };
}

/**
 * Validate before downloading.
 * @returns {{ ok: boolean, issues: Array<{ field: string, message: string }> }}
 */
export function validateKeepsakeOptions(options, context) {
  const issues = [];
  if (!options.formatId) issues.push({ field: 'formatId', message: 'Choose a keepsake format.' });
  if (!options.templateId) issues.push({ field: 'templateId', message: 'Choose a template.' });
  if (!getKeepsakeTiers(context.formats.find((f) => f.id === options.formatId), context.features).includes(options.tier)) {
    issues.push({ field: 'tier', message: 'That file type is not available.' });
  }
  return { ok: issues.length === 0, issues };
}

/**
 * Request for the keepsake engine (renderKeepsakePreview / exportKeepsake), in the shape
 * engine/keepsake/request.js normalises: ids for format and template, personal text, and
 * view / featured print / border / ground / tassel options.
 * @param {object} options  normalised options
 * @param {KeepsakeContext} context
 * @param {{ tier?: 'digital'|'print', formatId?: string }} [overrides]  e.g. other formats in the "all formats" pack
 * @returns {{ format: string, template: string, project: object, garment: object, tier: string,
 *             text: { title: string, line: string }, options: object, fileBase: string }}
 */
export function buildKeepsakeRequest(options, context, overrides = {}) {
  const format = context.formats.find((f) => f.id === (overrides.formatId ?? options.formatId));
  if (!format) throw new TypeError('Unknown keepsake format.');
  const templates = templatesForFormat(context.templates, format);
  const template = templates.find((t) => t.id === options.templateId) ?? templates[0];
  if (!template) throw new TypeError('No template fits this keepsake format.');
  const tier = overrides.tier ?? options.tier;
  if (!getKeepsakeTiers(format, context.features).includes(tier)) throw new TypeError('Keepsake tier not available.');
  const grounds = groundChoicesFor(context, template, format);
  const background = grounds.includes(options.groundId) ? options.groundId : grounds[0];
  return {
    format: format.id,
    template: template.id,
    project: context.project,
    garment: context.garment,
    tier,
    text: keepsakeText(options, context.project),
    options: {
      view: options.viewId,
      regionId: options.regionId,
      slotId: options.slotId,
      ...(background ? { background } : {}),
      tasselHole: hasTasselHole(format) ? options.tasselHole !== false : false,
    },
    fileBase: defaultKeepsakeFileBase({ projectName: context.project?.name, formatId: format.id, tier }),
  };
}
