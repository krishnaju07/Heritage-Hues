import { useEffect, useRef } from 'react';
import { GARMENTS, getGarment } from '@/assets/garments';
import { ARTBOARD } from '@/constants';
import { getAmbientOcclusion } from '@/engine/fabric/ambientOcclusion.js';
import { drawGridCanvas } from '@/engine/fabric/canvasKit.js';
import { displaceCanvas } from '@/engine/fabric/displace.js';
import { getFoldField } from '@/engine/fabric/foldField.js';
import { generateTexturePixels, planTextureTile } from '@/engine/fabric/textureGen.js';
import { getPath2D } from '@/engine/geometry';

/*
 * Lab: fabric engine internals. Fold relief (shade multiply + light screen) with a stripe grid
 * displaced by the fold field, ambient occlusion, and seamless texture tiles (3 × 3) over dye colours.
 * Query: &garment=<id> &scale= &amount= &part=folds|textures
 */
const params = new URLSearchParams(window.location.search);
const scale = Number(params.get('scale') ?? 0.4);
const amount = Number(params.get('amount') ?? 1);

/** Weave studies (inspection only; the studio reads TextureParams from assets/textures). */
const WEAVE_STUDIES = [
  { id: 'plain', params: { weave: 'plain', pitch: 2.5, slub: 0.15, noise: 0.35, contrast: 0.45 } },
  { id: 'slub', params: { weave: 'plain', pitch: 3.5, slub: 0.85, noise: 0.5, contrast: 0.55 } },
  { id: 'twill', params: { weave: 'twill', pitch: 2.5, slub: 0.1, noise: 0.3, contrast: 0.55 } },
  { id: 'satin', params: { weave: 'satin', pitch: 1.8, slub: 0, noise: 0.15, contrast: 0.3 } },
  { id: 'basket', params: { weave: 'basket', pitch: 3, slub: 0.2, noise: 0.35, contrast: 0.55 } },
  { id: 'pile', params: { weave: 'pile', pitch: 2, slub: 0, noise: 0.5, contrast: 0.6 } },
  { id: 'sheer', params: { weave: 'sheer', pitch: 2.5, slub: 0.1, noise: 0.2, contrast: 0.55, sheer: true } },
  { id: 'jacquard', params: { weave: 'jacquard', pitch: 1.8, slub: 0, noise: 0.2, contrast: 0.6, figureScale: 60 } },
  { id: 'denim', params: { weave: 'denim', pitch: 2.2, slub: 0.55, noise: 0.45, contrast: 0.75 } },
];
const DYES = ['#6b1e2e', '#1f3d73', '#e9dcc4', '#141414'];

function stripes(width, height, s) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b9ab98';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#4a3b30';
  ctx.lineWidth = 2.2 * s;
  for (let x = 0; x < ARTBOARD.width; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x * s, 0);
    ctx.lineTo(x * s, height);
    ctx.stroke();
  }
  for (let y = 0; y < ARTBOARD.height; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y * s);
    ctx.lineTo(width, y * s);
    ctx.stroke();
  }
  return canvas;
}

function FoldPlate({ garment, viewId }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const view = garment.views[viewId];
    const width = Math.round(ARTBOARD.width * scale);
    const height = Math.round(ARTBOARD.height * scale);
    Object.assign(canvas, { width, height });
    const ctx = canvas.getContext('2d');
    const field = getFoldField(garment.id, viewId, view, { width, height, scale });
    const art = displaceCanvas(stripes(width, height, scale), field, amount);
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clip(getPath2D(view.silhouette));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(art, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(getAmbientOcclusion(view, { width, height, scale }), 0, 0, width, height);
    drawGridCanvas(ctx, field.shade, { cell: field.cell, scale });
    ctx.globalCompositeOperation = 'screen';
    drawGridCanvas(ctx, field.light, { cell: field.cell, scale });
    ctx.restore();
    canvas.dataset.maxDisplacement = field.maxDisplacement.toFixed(2);
  }, [garment, viewId]);
  return (
    <figure className="m-0">
      <canvas ref={ref} className="block h-auto w-full rounded-sm" />
      <figcaption className="mt-1 text-label text-ink-muted">
        {garment.name} · {viewId} · {garment.views[viewId].folds.length} folds
      </figcaption>
    </figure>
  );
}

function TextureTile({ study, tileScale }) {
  const ref = useRef(null);
  useEffect(() => {
    const plan = planTextureTile(study.params, { scale: tileScale });
    const tile = Object.assign(document.createElement('canvas'), { width: plan.width, height: plan.height });
    const tctx = tile.getContext('2d');
    const image = tctx.createImageData(plan.width, plan.height);
    image.data.set(generateTexturePixels(study.params, plan, 7));
    tctx.putImageData(image, 0, 0);
    const canvas = ref.current;
    const size = 300;
    Object.assign(canvas, { width: size * DYES.length, height: size });
    const ctx = canvas.getContext('2d');
    DYES.forEach((dye, index) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(index * size, 0, size, size);
      ctx.clip();
      ctx.fillStyle = dye;
      ctx.fillRect(index * size, 0, size, size);
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = ctx.createPattern(tile, 'repeat');
      ctx.fillRect(index * size, 0, size, size);
      ctx.restore();
    });
  }, [study, tileScale]);
  return (
    <figure className="m-0">
      <canvas ref={ref} className="block h-auto w-full rounded-sm" />
      <figcaption className="mt-1 text-label text-ink-muted">
        {study.id} · {tileScale} px/unit
      </figcaption>
    </figure>
  );
}

export default function EngineRenderFabric() {
  const part = params.get('part') ?? 'folds';
  const one = getGarment(params.get('garment'));
  const garments = one ? [one] : GARMENTS;
  return (
    <main className="min-h-dvh bg-app p-6 text-ink">
      <h1 className="type-serif text-title">Fabric engine</h1>
      {part === 'folds' && (
        <section className="mt-6 grid gap-6" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${one ? 520 : 240}px, 1fr))` }}>
          {garments.flatMap((garment) => ['front', 'back'].map((viewId) => <FoldPlate key={`${garment.id}-${viewId}`} garment={garment} viewId={viewId} />))}
        </section>
      )}
      {part === 'textures' && (
        <section className="mt-6 grid gap-5">
          {WEAVE_STUDIES.map((study) => (
            <div key={study.id} className="grid grid-cols-2 gap-4">
              <TextureTile study={study} tileScale={Number(params.get('tile') ?? 1)} />
              <TextureTile study={study} tileScale={4} />
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
