/*
 * Keepsake requests: the one boundary where data from the UI enters the
 * keepsake engine. Everything is checked and normalised here, so the painters
 * can trust what they receive.
 */
import { getGarment } from '@/assets/garments';
import { getKeepsakeFormat, getKeepsakeTemplate, getTemplateLayout } from '@/assets/keepsakes';
import { BRAND } from '@/config/brand.js';
import { VIEWS } from '@/constants';
import { normalizeSignature } from '@/engine/export/signature.js';
import { AppError, sanitizeText, slugify } from '@/utils';

export const KEEPSAKE_TIERS = Object.freeze(['digital', 'print']);
/** Longest title / personal line a keepsake prints. */
export const KEEPSAKE_TEXT_LIMIT = 60;

const FILE_EXTENSIONS = Object.freeze(['png', 'pdf']);
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const invalid = (code, message) => new AppError(`keepsake/${code}`, message);

/**
 * @typedef {object} KeepsakeRequest
 * @property {string|object} format          format id (or KeepsakeFormat); `formatId` is accepted too
 * @property {string|object} template        template id (or KeepsakeTemplate); `templateId` is accepted too
 * @property {object} project                the Project (§4.2)
 * @property {object} [garment]              GarmentDef; defaults to the project's garment
 * @property {'digital'|'print'} [tier]      default 'digital'
 * @property {{ title?: string, line?: string }} [text]
 * @property {{ view?: 'front'|'back', regionId?: string, slotId?: string, background?: string, tasselHole?: boolean }} [options]
 * @property {{ text: string, mark?: object }} [signature]  closing line for downloads (BRAND.keepsakeSignature),
 *           optionally led by the door mark (DOOR_MARK); drawn in the brand slot, on print keepsakes too
 */

/**
 * @typedef {object} NormalizedKeepsakeRequest
 * @property {object} format  @property {object} template  @property {object} project  @property {object} garment
 * @property {'digital'|'print'} tier
 * @property {{ title: string, line: string }} text
 * @property {{ view: 'front'|'back', regionId: string|null, slotId: string|null, background: string, tasselHole: boolean }} options
 * @property {{ text: string, mark: object|null } | null} signature  sanitised (see engine/export/signature.js)
 */

/** Minimal structural check: the project came from the store, but keepsakes must never throw mid-render. */
export function isRenderableProject(project) {
  return (
    isObject(project) &&
    typeof project.garmentId === 'string' &&
    isObject(project.regions) &&
    isObject(project.borders) &&
    isObject(project.motifs) &&
    Array.isArray(project.motifs.front) &&
    Array.isArray(project.motifs.back)
  );
}

/** Personal text, sanitised and capped. */
export function normalizeKeepsakeText(text) {
  const source = isObject(text) ? text : {};
  return {
    title: sanitizeText(source.title, KEEPSAKE_TEXT_LIMIT),
    line: sanitizeText(source.line, KEEPSAKE_TEXT_LIMIT),
  };
}

function pickFormat(request) {
  const value = request.formatId ?? request.format;
  const format = isObject(value) ? getKeepsakeFormat(value.id) : getKeepsakeFormat(value);
  if (!format) throw invalid('unknown-format', 'That keepsake format is not available.');
  return format;
}

function pickTemplate(request, format) {
  const value = request.templateId ?? request.template;
  const template = isObject(value) ? getKeepsakeTemplate(value.id) : getKeepsakeTemplate(value);
  if (!template) throw invalid('unknown-template', 'That keepsake design is not available.');
  if (!getTemplateLayout(template, format)) {
    throw invalid('no-layout', `${template.name} is not available for ${format.name}.`);
  }
  return template;
}

function pickGarment(request, project) {
  const given = request.garment;
  if (isObject(given) && given.id === project.garmentId && isObject(given.views)) return given;
  const garment = getGarment(project.garmentId);
  if (!garment) throw invalid('unknown-garment', 'The garment for this design could not be found.');
  return garment;
}

const hasMeta = (list, id) => Array.isArray(list) && list.some((entry) => entry?.id === id);

/** Options cleaned against the project, garment and template. */
export function normalizeKeepsakeOptions(options, { project, garment, template }) {
  const source = isObject(options) ? options : {};
  const regionId =
    typeof source.regionId === 'string' && isObject(project.regions[source.regionId]) && hasMeta(garment.regions, source.regionId)
      ? source.regionId
      : null;
  const slotId =
    typeof source.slotId === 'string' && isObject(project.borders[source.slotId]) && hasMeta(garment.borders, source.slotId)
      ? source.slotId
      : null;
  return {
    view: VIEWS.includes(source.view) ? source.view : 'front',
    regionId,
    slotId,
    background: template.grounds.includes(source.background) ? source.background : template.grounds[0],
    tasselHole: source.tasselHole !== false,
  };
}

/**
 * Validate and normalise a keepsake request. Throws AppError('keepsake/…') with a
 * message that can be shown to people.
 * @param {KeepsakeRequest} request
 * @returns {NormalizedKeepsakeRequest}
 */
export function normalizeKeepsakeRequest(request) {
  if (!isObject(request)) throw invalid('invalid-request', 'The keepsake could not be prepared.');
  const format = pickFormat(request);
  const template = pickTemplate(request, format);
  const tier = request.tier ?? 'digital';
  if (!KEEPSAKE_TIERS.includes(tier)) throw invalid('invalid-tier', 'That keepsake quality is not available.');
  if (tier === 'print' && !format.print) {
    throw invalid('print-unavailable', `${format.name} is a screen keepsake and has no print version.`);
  }
  const { project } = request;
  if (!isRenderableProject(project)) throw invalid('invalid-project', 'This design could not be read. Reopen it and try again.');
  const garment = pickGarment(request, project);
  return {
    format,
    template,
    project,
    garment,
    tier,
    text: normalizeKeepsakeText(request.text),
    options: normalizeKeepsakeOptions(request.options, { project, garment, template }),
    signature: normalizeSignature(request.signature),
  };
}

/**
 * Download name: "heritage-hues-<title>-<format>-<template>[-print].<ext>".
 * @param {{ title?: string, format: { id: string }, template: { id: string }, tier?: string, extension?: string }} params
 */
export function buildKeepsakeFileName({ title, format, template, tier = 'digital', extension = 'png' }) {
  const ext = FILE_EXTENSIONS.includes(extension) ? extension : 'png';
  const parts = [slugify(BRAND.product, 'keepsake'), slugify(title, 'keepsake'), format.id, template.id];
  if (tier === 'print') parts.push('print');
  return `${parts.join('-')}.${ext}`;
}
