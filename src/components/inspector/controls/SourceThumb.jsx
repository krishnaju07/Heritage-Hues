import { memo, useMemo } from 'react';
import { ImageOff } from 'lucide-react';
import { getMotif } from '@/assets/motifs';
import { buildMotifSvg } from '@/engine/motif';
import { cn, isSafeImageDataUrl, reportError } from '@/utils';

// Library thumbnails are rebuilt from vector data; a small cache keeps list
// scrolling and re-renders from re-serialising the same SVG.
const CACHE_LIMIT = 400;
const svgCache = new Map();

function cached(key, build) {
  if (svgCache.has(key)) return svgCache.get(key);
  const value = build();
  if (svgCache.size >= CACHE_LIMIT) svgCache.delete(svgCache.keys().next().value);
  svgCache.set(key, value);
  return value;
}

const svgDataUrl = (markup) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

/**
 * Image URL for a source thumbnail, or null when the source cannot be shown.
 * Raster uploads must pass the one image-src guard; vector uploads are
 * already-sanitised markup loaded through <img>, which never runs scripts.
 * @param {object|null} source
 * @param {object} [colors]
 * @param {(id: string) => object|null} getAsset
 */
export function getSourceThumbUrl(source, colors, getAsset) {
  if (source?.kind === 'motif') {
    const motif = getMotif(source.motifId);
    if (!motif) return null;
    const key = `${source.motifId}|${JSON.stringify(colors ?? {})}`;
    return cached(key, () => {
      try {
        return svgDataUrl(buildMotifSvg(motif, colors ?? {}, { width: 96, height: 96 }));
      } catch (error) {
        reportError(error, 'inspector: motif thumbnail');
        return null;
      }
    });
  }
  if (source?.kind === 'asset') {
    const asset = getAsset?.(source.assetId);
    if (asset?.kind === 'raster') return isSafeImageDataUrl(asset.dataUrl) ? asset.dataUrl : null;
    if (asset?.kind === 'vector' && typeof asset.svg === 'string') {
      return cached(`asset:${asset.id}:${asset.svg.length}`, () => svgDataUrl(asset.svg));
    }
  }
  return null;
}

/**
 * Small square preview of a Source (library motif or upload) on a sunken well.
 * Decorative by default: the surrounding control carries the accessible name.
 * @param {object} props
 * @param {object|null} props.source
 * @param {object} [props.colors]           slot overrides to preview
 * @param {(id: string) => object|null} props.getAsset
 * @param {string} [props.className]        sizing classes (default size-9)
 * @param {string} [props.alt]
 */
export const SourceThumb = memo(function SourceThumb({ source, colors, getAsset, className, alt = '' }) {
  const src = useMemo(() => getSourceThumbUrl(source, colors, getAsset), [source, colors, getAsset]);
  return (
    <span
      className={cn(
        'grid size-9 shrink-0 place-items-center overflow-hidden rounded-xs border border-line bg-sunken',
        className,
      )}
    >
      {src ? (
        <img src={src} alt={alt} width={96} height={96} className="size-full object-contain p-0.5" draggable={false} />
      ) : (
        <ImageOff aria-hidden="true" className="size-4 text-ink-subtle" />
      )}
    </span>
  );
});
