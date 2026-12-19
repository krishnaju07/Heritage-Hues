/*
 * The frame chooser's data (docs/EXPERIENCE.md §1.3, §2): each keepsake frame as a
 * true-proportion outline with its keepsake format's name and size, and the studio link.
 * Pure: frames (FRAMES from '@/assets/garments') and formats are passed in, so tests can
 * feed fixtures.
 */
import { buildFrameStudioUrl } from './experienceUrls.js';

const GROUP_OF_KIND = { print: 'paper', digital: 'screen' };

const isBox = (b) =>
  Boolean(b) && [b.x, b.y, b.width, b.height].every(Number.isFinite) && b.width > 0 && b.height > 0;

/**
 * Short size for the chooser: "2 × 6 in", "148 × 210 mm" (A5), "1290 × 2796" (screens).
 * @param {object} format KeepsakeFormat
 */
export function frameSizeLabel(format) {
  if (format.kind === 'digital' || !(format.widthMm > 0)) {
    return `${format.digital.width} × ${format.digital.height}`;
  }
  const parts = String(format.sizeLabel ?? '').split(' · ');
  return parts.find((part) => part.includes('×')) ?? parts[0];
}

/** The same size in words for screen readers: "2 by 6 inches", "1290 by 2796 pixels". */
export function spokenSizeLabel(size, format) {
  const words = size
    .replace(/\s×\s/g, ' by ')
    .replace(/ in$/, ' inches')
    .replace(/ mm$/, ' millimetres');
  return format.kind === 'digital' ? `${words} pixels` : words;
}

const rectPath = ({ x, y, width, height }) => `M${x} ${y}H${x + width}V${y + height}H${x}Z`;

/**
 * Outline geometry in artboard units, from the frame's front view: the silhouette, the inner
 * `panel` window, punched holes (button details) and hint lines (any other detail with a
 * path). A frame without a silhouette is drawn as its bounds.
 * @returns {{ silhouette: string, panel: string|null, holes: {x:number,y:number,r:number}[], lines: string[] }}
 */
export function frameOutline(frame, bounds) {
  const front = frame?.views?.front;
  const details = Array.isArray(front?.details) ? front.details : [];
  return {
    silhouette: typeof front?.silhouette === 'string' && front.silhouette ? front.silhouette : rectPath(bounds),
    panel: front?.regions?.find((region) => region.id === 'panel')?.path ?? null,
    holes: details
      .filter((d) => d.kind === 'button' && [d.x, d.y, d.r].every(Number.isFinite))
      .map(({ x, y, r }) => ({ x, y, r })),
    lines: details.filter((d) => d.kind !== 'button' && typeof d.path === 'string').map((d) => d.path),
  };
}

/**
 * @typedef {object} FrameChoice
 * @property {string} id            'frame-bookmark'
 * @property {string} formatId      'bookmark'
 * @property {string} name          'Bookmark' (the keepsake format's name)
 * @property {string} size          '2 × 6 in'
 * @property {string} label         'Bookmark · 2 × 6 in'
 * @property {string} spokenSize    '2 by 6 inches'
 * @property {'paper'|'screen'} group
 * @property {{ x: number, y: number, width: number, height: number }} bounds   artboard units
 * @property {ReturnType<typeof frameOutline>} outline
 * @property {string} href          '/studio/new?garment=frame-bookmark&look=04&print=archive-04'
 */

/**
 * @param {object} options
 * @param {object[]} options.frames                       FRAMES
 * @param {(id: string) => object|null} options.getFormat getKeepsakeFormat
 * @param {string|null} [options.lookNumber]              carried to the studio as &look=
 * @param {string|null} [options.printId]                 carried to the studio as &print=
 * @returns {FrameChoice[]}  frames without a known format or valid bounds are left out
 */
export function buildFrameChoices({ frames, getFormat, lookNumber = null, printId = null }) {
  return (frames ?? []).flatMap((frame) => {
    const format = typeof frame?.id === 'string' ? getFormat(frame.keepsakeFormatId) : null;
    if (!format || !isBox(frame.bounds)) return [];
    const size = frameSizeLabel(format);
    return [
      {
        id: frame.id,
        formatId: format.id,
        name: format.name,
        size,
        label: `${format.name} · ${size}`,
        spokenSize: spokenSizeLabel(size, format),
        group: GROUP_OF_KIND[format.kind] ?? 'paper',
        bounds: frame.bounds,
        outline: frameOutline(frame, frame.bounds),
        href: buildFrameStudioUrl(frame.id, { lookNumber, printId }),
      },
    ];
  });
}

/**
 * Choices split into the keepsake groups ("To print", "For screens"), empty groups dropped.
 * @param {FrameChoice[]} choices
 * @param {{ id: string, label: string }[]} groups  KEEPSAKE_FORMAT_GROUPS
 */
export function groupFrameChoices(choices, groups) {
  return groups
    .map((group) => ({ id: group.id, label: group.label, choices: choices.filter((c) => c.group === group.id) }))
    .filter((group) => group.choices.length > 0);
}
