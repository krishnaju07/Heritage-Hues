/*
 * Keepsake frames as GarmentDefs (docs/EXPERIENCE.md §2): the frame rectangle
 * (`bounds`) has the keepsake format's exact aspect, centred on the artboard
 * and as large as fits inside FRAME_MARGIN. Views carry a `field` region (the
 * whole frame), an optional `panel` window on the front, an `edge-border` ring
 * inside the perimeter and a `panel-border` ring centred on the window edge.
 * No folds and no seams: a frame is paper or a screen, not cloth.
 */
import { ARTBOARD } from '@/constants';
import { getKeepsakeFormat } from '@/assets/keepsakes/formats.js';
import { band, region } from '../../_build/define.js';
import { outlinePath, rectOutline, reverseOutline } from './shapes.js';

/** Artboard units kept clear around every frame. */
export const FRAME_MARGIN = 90;

/**
 * The aspect (width / height) a keepsake is made at: the trim size for paper
 * formats, the pixel size for screen formats.
 * @param {{ widthMm: number|null, heightMm: number|null, digital: { width: number, height: number } }} format
 */
export function formatAspect(format) {
  if (format.widthMm && format.heightMm) return format.widthMm / format.heightMm;
  return format.digital.width / format.digital.height;
}

const tenth = (value) => Math.round(value * 10) / 10;

/**
 * Frame rectangle of a keepsake format on the artboard, symmetric about both
 * centre lines, to a tenth of a unit (the precision of every garment path).
 * @param {string} formatId  src/assets/keepsakes/formats.js id
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function frameBounds(formatId) {
  const format = getKeepsakeFormat(formatId);
  if (!format) throw new Error(`keepsake frame: unknown keepsake format "${formatId}"`);
  const aspect = formatAspect(format);
  const maxWidth = ARTBOARD.width - 2 * FRAME_MARGIN;
  const maxHeight = ARTBOARD.height - 2 * FRAME_MARGIN;
  const width = Math.min(maxWidth, maxHeight * aspect);
  const height = width / aspect;
  const x = tenth((ARTBOARD.width - width) / 2);
  const y = tenth((ARTBOARD.height - height) / 2);
  return { x, y, width: tenth(ARTBOARD.width - 2 * x), height: tenth(ARTBOARD.height - 2 * y) };
}

/**
 * Front and back views of a frame.
 * @param {object} spec
 * @param {{ x: number, y: number, width: number, height: number }} spec.bounds
 * @param {number} [spec.corner]                  corner radius of the frame outline
 * @param {import('./shapes.js').Outline|null} [spec.panel]  the window outline (front only)
 * @param {{ front?: object[], back?: object[] }} [spec.details]
 */
export function frameViews({ bounds, corner = 0, panel = null, details = {} }) {
  const outline = rectOutline(bounds, corner);
  const silhouette = outlinePath(outline);
  const edge = band('edge-border', outlinePath(reverseOutline(outline)), 'left', ['field']);
  const front = {
    silhouette,
    regions: [region('field', silhouette)],
    borders: [edge],
    folds: [],
    seams: [],
    details: details.front ?? [],
  };
  if (panel) {
    front.regions.push(region('panel', outlinePath(panel)));
    front.borders.push(band('panel-border', outlinePath(reverseOutline(panel)), 'center', ['field', 'panel']));
  }
  const back = {
    silhouette,
    regions: [region('field', silhouette)],
    borders: [edge],
    folds: [],
    seams: [],
    details: details.back ?? [],
  };
  return { front, back };
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze(value[key]);
  }
  return value;
}

/**
 * Finalise a frame: metadata from its views, the keepsake fields, frozen.
 * @param {object} spec
 * @param {string} spec.id                `frame-<format id>` (social: `frame-social`)
 * @param {string} spec.name
 * @param {string} spec.formatId          keepsake format id
 * @param {string} spec.sizeLabel         short size for pickers, e.g. "2 × 6 in"
 * @param {string} spec.description       one line
 * @param {{ x: number, y: number, width: number, height: number }} spec.bounds
 * @param {{ front: object, back: object }} spec.views
 * @param {object} spec.defaults          GarmentDefaults plus realism and stage
 * @returns {Readonly<object>} GarmentDef with kind 'frame'
 */
export function defineFrame({ id, name, formatId, sizeLabel, description, bounds, views, defaults }) {
  const format = getKeepsakeFormat(formatId);
  if (!format) throw new Error(`keepsake frame ${id}: unknown keepsake format "${formatId}"`);
  const hasPanel = views.front.regions.some((r) => r.id === 'panel');
  return deepFreeze({
    id,
    name,
    category: format.kind === 'print' ? 'Paper' : 'Screen',
    description,
    kind: 'frame',
    keepsakeFormatId: formatId,
    bounds,
    sizeLabel,
    regions: [
      { id: 'field', label: 'Field', group: 'body' },
      ...(hasPanel ? [{ id: 'panel', label: 'Window', group: 'trims' }] : []),
    ],
    borders: [
      { id: 'edge-border', label: 'Edge border' },
      ...(hasPanel ? [{ id: 'panel-border', label: 'Window border' }] : []),
    ],
    views,
    defaults,
  });
}
