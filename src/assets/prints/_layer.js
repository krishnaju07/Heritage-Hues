/*
 * Print layer builder: a complete PrintLayer without `id` (docs/ARCHITECTURE.md §4.3), defaults
 * taken from LIMITS. Layers that must line up (e.g. a motif and a filler between) share one repeat
 * type and cell (size + spacing) and differ only in offset, so alignment does not depend on how a
 * renderer phases different repeat types.
 */
import { LIMITS } from '@/constants';

/**
 * @param {string} motifId
 * @param {Partial<{ colors: object, repeat: string, size: number, spacingX: number, spacingY: number,
 *   rotation: number, angle: number, offsetX: number, offsetY: number, opacity: number, blend: string,
 *   scatter: object, radial: object, single: object }>} [options]
 */
export function printLayer(motifId, options = {}) {
  return {
    visible: true,
    source: { kind: 'motif', motifId },
    colors: { ...(options.colors ?? {}) },
    repeat: options.repeat ?? 'grid',
    size: options.size ?? LIMITS.printSize.default,
    spacingX: options.spacingX ?? LIMITS.printSpacing.default,
    spacingY: options.spacingY ?? LIMITS.printSpacing.default,
    rotation: options.rotation ?? 0,
    angle: options.angle ?? 0,
    offsetX: options.offsetX ?? 0,
    offsetY: options.offsetY ?? 0,
    opacity: options.opacity ?? 1,
    blend: options.blend ?? 'source-over',
    scatter: {
      seed: 7,
      density: LIMITS.scatterDensity.default,
      jitter: LIMITS.scatterJitter.default,
      randomRotation: false,
      ...(options.scatter ?? {}),
    },
    radial: {
      count: LIMITS.radialCount.default,
      rings: LIMITS.radialRings.default,
      cx: 0.5,
      cy: 0.5,
      ...(options.radial ?? {}),
    },
    single: { x: 0.5, y: 0.5, ...(options.single ?? {}) },
  };
}

/** Same colour in all four slots (plain dots, lines, tone-on-tone grounds). */
export const solid = (color) => ({ primary: color, secondary: color, accent: color, ink: color });
