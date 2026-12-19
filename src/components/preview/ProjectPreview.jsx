import { useEffect, useMemo, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getGarment } from '@/assets/garments';
import { Skeleton } from '@/components/common';
import { cn, reportError } from '@/utils';
import { peekPreview, previewKey, renderProjectPreview } from './previewRenderer.js';
import { projectForPreview } from './previewStage.js';
import { useLibraryResolvers } from './useLibraryResolvers.js';
import { usePreviewTheme } from './usePreviewTheme.js';

const ROOT_MARGIN = '240px';

/** Device pixel width to render for a CSS width (capped for memory). */
function pixelWidthFor(width) {
  const dpr = typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  return Math.min(1600, Math.max(64, Math.round(width * dpr)));
}

/**
 * A rendered preview of a project view, drawn by the same engine as the
 * studio. Renders lazily when it scrolls near the viewport, shows a skeleton
 * meanwhile, and caches by project id + updatedAt + size + stage, so a card
 * only re-renders after the design (or the theme stage) changes.
 *
 * @param {object} props
 * @param {object} props.project          Project document
 * @param {'front'|'back'} [props.view='front']
 * @param {number} [props.width=320]      CSS width the preview is shown at (sets the render resolution)
 * @param {'theme'|'design'} [props.stage='theme']
 *   'theme': in the dark theme a design on the default ivory stage is shown on the charcoal studio
 *   stage (thumbnails, plates); 'design': always the design's own stage, for views drawn on that
 *   stage colour (present mode)
 * @param {string} [props.className]      sizing of the 4:5 frame (defaults to full width)
 * @param {string} [props.alt]            accessible description; defaults to "<name> — <garment>, front view"
 */
export function ProjectPreview({ project, view = 'front', width = 320, stage = 'theme', className, alt }) {
  const frameRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const resolvers = useLibraryResolvers();
  const { theme } = usePreviewTheme();
  const shown = useMemo(() => projectForPreview(project, { theme, stage }), [project, theme, stage]);
  const pixelWidth = pixelWidthFor(width);
  const key = previewKey(shown, view, pixelWidth);
  const [state, setState] = useState(() => ({ key, src: peekPreview(key), failed: false }));
  const current = state.key === key ? state : { key, src: peekPreview(key), failed: false };

  useEffect(() => {
    const node = frameRef.current;
    if (!node || visible) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: ROOT_MARGIN },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible || !shown) return undefined;
    let alive = true;
    const cached = peekPreview(key);
    if (cached) {
      setState({ key, src: cached, failed: false });
      return undefined;
    }
    renderProjectPreview(shown, view, pixelWidth, resolvers).then(
      (src) => alive && setState({ key, src, failed: false }),
      (error) => {
        reportError(error, 'project preview');
        if (alive) setState({ key, src: null, failed: true });
      },
    );
    return () => {
      alive = false;
    };
    // `key` captures project id, updatedAt, view, size and stage; the project object itself changes identity often.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, key, resolvers]);

  const garment = getGarment(project?.garmentId);
  const label = alt ?? `${project?.name ?? 'Untitled design'} — ${garment?.name ?? 'garment'}, ${view} view`;

  return (
    <div ref={frameRef} className={cn('relative aspect-[4/5] w-full overflow-hidden bg-sunken', className)}>
      {current.src ? (
        <img
          src={current.src}
          alt={label}
          width={pixelWidth}
          height={Math.round(pixelWidth * 1.25)}
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : current.failed ? (
        <div role="img" aria-label={`${label} (preview unavailable)`} className="absolute inset-0 grid place-items-center text-ink-subtle">
          <ImageOff aria-hidden="true" size={20} strokeWidth={1.5} />
        </div>
      ) : (
        <div role="img" aria-label={label} aria-busy="true" className="absolute inset-0">
          <Skeleton className="absolute inset-0 rounded-none" />
        </div>
      )}
    </div>
  );
}
