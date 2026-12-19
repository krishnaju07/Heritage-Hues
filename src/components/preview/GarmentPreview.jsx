import { memo, useMemo } from 'react';
import { buildGarmentPreviewSvg, getGarment } from '@/assets/garments';
import { cn, reportError } from '@/utils';
import { usePreviewTheme } from './usePreviewTheme.js';

/** Encodes trusted, locally generated SVG markup as an image URL. */
const toDataUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/**
 * Fast flat illustration of a garment view (no engine render): regions in
 * their colours, border bands, seams and details. For garment pickers and
 * library tiles. The flat is transparent, so it sits on the tile's own
 * surface; in the dark theme its outline switches to a light ink token so
 * dark garments still read on dark surfaces.
 *
 * @param {object} props
 * @param {string} props.garmentId
 * @param {'front'|'back'} [props.view='front']
 * @param {Record<string, string>} [props.colors]   region id → hex; defaults to the garment's original colours
 * @param {'artboard'|'garment'} [props.frame='garment'] fit the garment or show the full artboard
 * @param {string} [props.alt]       accessible name; defaults to "<garment>, front view"; pass '' when decorative
 * @param {string} [props.className] sizing; the image keeps its aspect (object-contain)
 */
function GarmentPreviewImpl({ garmentId, view = 'front', colors, frame = 'garment', alt, className }) {
  const garment = getGarment(garmentId);
  const { outline } = usePreviewTheme();
  const colorKey = colors ? JSON.stringify(colors) : '';
  const src = useMemo(() => {
    if (!garment) return null;
    try {
      const options = { colors, frame, idPrefix: `gp-${garment.id}-${view}`, ...(outline ? { ink: outline } : {}) };
      return toDataUrl(buildGarmentPreviewSvg(garment, view, options));
    } catch (error) {
      reportError(error, 'garment preview');
      return null;
    }
    // colours are compared by value (colorKey), not identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [garment, view, colorKey, frame, outline]);

  const label = alt ?? (garment ? `${garment.name}, ${view} view` : 'Garment');
  if (!src) {
    return <div role={alt === '' ? undefined : 'img'} aria-label={alt === '' ? undefined : label} className={cn('bg-sunken', className)} />;
  }
  return (
    <img
      src={src}
      alt={label}
      decoding="async"
      draggable={false}
      className={cn('block object-contain', className)}
    />
  );
}

/** Garment flat preview; memoised on garment, view, colours, frame and the theme's outline ink. */
export const GarmentPreview = memo(GarmentPreviewImpl);
