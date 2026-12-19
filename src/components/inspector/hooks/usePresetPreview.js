import { useEffect, useState } from 'react';
import { renderBorderStrip } from '@/engine/border';
import { createResolvers, loadSourceImage, peekSourceImage } from '@/engine/motif';
import { paintPrintLayer } from '@/engine/pattern';
import { reportError } from '@/utils';

/*
 * Preset previews are drawn by the same engine as the garment, so a swatch
 * shows exactly what applying the preset will print. Renders are queued one
 * at a time (a grid of twenty must not block input) and cached as data URLs
 * for the session.
 */
const previews = new Map();
const resolvers = createResolvers({ getAsset: () => null });
let queue = Promise.resolve();

const PRINT_PX = 224;
const STRIP_PX = { width: 560, height: 72 };

function canvasOf(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Garment-unit window that shows a few repeats of the design's first layer. */
function previewSpan(prints) {
  const first = prints[0];
  if (!first) return 240;
  const cell = first.size + Math.max(first.spacingX ?? 0, first.spacingY ?? 0);
  return Math.min(900, Math.max(first.size * 1.6, cell * 2.4));
}

async function renderPrintPreview({ color, prints = [] }) {
  const canvas = canvasOf(PRINT_PX, PRINT_PX);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color ?? '#efe7da';
  ctx.fillRect(0, 0, PRINT_PX, PRINT_PX);
  const span = previewSpan(prints);
  const scale = PRINT_PX / span;
  const bounds = { x: 0, y: 0, width: span, height: span };
  for (const layer of prints) {
    if (layer.visible === false) continue;
    const image = await loadSourceImage(layer.source, layer.colors ?? {}, Math.ceil(layer.size * scale * 2), resolvers);
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    paintPrintLayer(ctx, { layer, bounds, grain: 0, warp: { type: 'none' }, scale, image });
    ctx.restore();
  }
  return canvas.toDataURL('image/png');
}

async function renderBorderPreview(style) {
  // Band drawn straight; length chosen so the strip keeps the swatch's aspect.
  const scale = STRIP_PX.height / Math.max(style.width, 1);
  const length = STRIP_PX.width / scale;
  const px = (layer) => Math.ceil(style.width * layer.size * scale * 2);
  await Promise.all(
    style.layers.map((layer) => loadSourceImage(layer.source, layer.colors ?? {}, px(layer), resolvers)),
  );
  const getImage = (layer, pixelSize) => peekSourceImage(layer.source, layer.colors ?? {}, pixelSize);
  const strip = renderBorderStrip({ ...style, visible: true }, { length, scale, getImage });
  const canvas = canvasOf(STRIP_PX.width, STRIP_PX.height);
  canvas.getContext('2d').drawImage(strip, 0, 0, STRIP_PX.width, STRIP_PX.height);
  return canvas.toDataURL('image/png');
}

function useQueuedPreview(key, input, render, enabled) {
  const [url, setUrl] = useState(() => previews.get(key) ?? null);

  useEffect(() => {
    if (previews.has(key)) {
      setUrl(previews.get(key));
      return undefined;
    }
    if (!enabled || !input) return undefined;
    let cancelled = false;
    queue = queue
      .then(async () => {
        if (cancelled || previews.has(key)) return;
        const dataUrl = await render(input);
        previews.set(key, dataUrl);
        if (!cancelled) setUrl(dataUrl);
      })
      .catch((error) => reportError(error, `inspector: preview ${key}`));
    return () => {
      cancelled = true;
    };
  }, [key, input, render, enabled]);

  return url;
}

/**
 * Data URL swatch of a print preset ({ color, prints }), or null while rendering.
 * @param {string} key   stable cache key (preset id)
 * @param {{ color?: string, prints: object[] } | null} design
 * @param {{ enabled?: boolean }} [options]
 */
export function usePrintPreview(key, design, { enabled = true } = {}) {
  return useQueuedPreview(`print:${key}`, design, renderPrintPreview, enabled);
}

/**
 * Data URL of a border style laid straight, or null while rendering.
 * @param {string} key   stable cache key (preset id)
 * @param {object | null} style   BorderStyle (without `visible`)
 * @param {{ enabled?: boolean }} [options]
 */
export function useBorderPreview(key, style, { enabled = true } = {}) {
  return useQueuedPreview(`border:${key}`, style, renderBorderPreview, enabled);
}
