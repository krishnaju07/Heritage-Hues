import { useEffect, useRef } from 'react';
import { KEEPSAKE_GROUND_IDS } from '@/assets/keepsakes';
import { ensureKeepsakeFonts } from '@/engine/keepsake/fonts.js';
import { paintGround } from '@/engine/keepsake/paint/ground.js';
import { paintPalette, paintRule, paintTasselHole } from '@/engine/keepsake/paint/ornament.js';
import { paintBrandMark, paintLabelSlot, paintTextSlot } from '@/engine/keepsake/paint/text.js';
import { reportError } from '@/utils';

/*
 * Dev lab: the keepsake grounds (paper, concrete, charcoal) and the canvas
 * typography at card size, without any project. /lab.html?view=keepsake-grounds
 */

const W = 540;
const H = 760;
const text = (type, rect, props) => ({
  type,
  box: { x: rect[0] * W, y: rect[1] * H, width: rect[2] * W, height: rect[3] * H },
  align: 'left',
  valign: 'top',
  rotate: 0,
  maxLines: 1,
  color: 'ink',
  lineHeight: 1.2,
  ...props,
});

function GroundCard({ ground }) {
  const ref = useRef(null);
  useEffect(() => {
    let live = true;
    ensureKeepsakeFonts()
      .then(() => {
        if (!live || !ref.current) return;
        const ctx = ref.current.getContext('2d');
        const scene = { layout: { short: W, pxPerMm: W / 127 }, content: { palette: ['#6b1e2e', '#c9a15a', '#2b3a67', '#e8d9bf', '#1f1b18'] } };
        paintGround(ctx, { x: 0, y: 0, width: W, height: H }, ground, { seed: 7, unit: W / 100 });
        const tone = ground;
        paintTextSlot(ctx, text('eyebrow', [0.08, 0.08, 0.84, 0.03], { font: 'sans', weight: 600, case: 'upper', tracking: 0.18, color: 'goldText', fontPx: 12, tone }), 'Kurta · Spring / Summer');
        paintTextSlot(ctx, text('title', [0.08, 0.12, 0.84, 0.14], { font: 'serif', weight: 500, fontPx: 46, maxLines: 2, tone, lineHeight: 1.1 }), 'The Pink Cape of the Ajrakh Garden');
        paintTextSlot(ctx, text('title', [0.08, 0.27, 0.84, 0.05], { font: 'serif', weight: 600, case: 'upper', tracking: 0.02, fontPx: 26, tone }), 'Look 01 — The Pink Cape');
        paintRule(ctx, { box: { x: 0.08 * W, y: 0.34 * H, width: 0.84 * W, height: 8 }, ornament: true, color: 'rule', tone }, scene);
        paintLabelSlot(ctx, text('label', [0.08, 0.37, 0.4, 0.16], { font: 'serif', weight: 400, fontPx: 15, lineHeight: 1.35, maxLines: 4, headingColor: 'goldText', tone }), [{ heading: 'Fabric', body: 'Hand-block printed Ajrakh silk · Tailored cotton-linen' }]);
        paintLabelSlot(ctx, text('label', [0.52, 0.37, 0.4, 0.16], { font: 'serif', weight: 400, fontPx: 15, lineHeight: 1.35, maxLines: 4, headingColor: 'goldText', tone }), [{ heading: 'Details', body: 'Wrap bodice · Flowing cape sleeves · Wide-leg trousers' }]);
        paintTextSlot(ctx, text('line', [0.08, 0.56, 0.84, 0.04], { font: 'serif', weight: 400, italic: true, fontPx: 18, color: 'muted', tone }), 'Designed by Asha, for Amma');
        paintPalette(ctx, { box: { x: 0.08 * W, y: 0.63 * H, width: 0.84 * W, height: 20 }, max: 6, align: 'left', shape: 'square', tone }, scene);
        paintTasselHole(ctx, { box: { x: W / 2 - 18, y: 0.7 * H, width: 36, height: 36 } }, scene);
        paintBrandMark(ctx, text('brandMark', [0.08, 0.84, 0.84, 0.03], { fontPx: 10, tracking: 0.2, layout: 'inline', tone }));
        paintBrandMark(ctx, text('brandMark', [0.3, 0.89, 0.4, 0.06], { fontPx: 10, tracking: 0.2, layout: 'stacked', align: 'center', tone }));
      })
      .catch((error) => reportError(error, 'keepsake grounds lab'));
    return () => {
      live = false;
    };
  }, [ground]);
  return (
    <figure className="flex flex-col gap-2">
      <canvas ref={ref} width={W} height={H} className="shadow-panel" aria-label={`${ground} ground`} />
      <figcaption className="type-eyebrow text-ink-subtle">{ground}</figcaption>
    </figure>
  );
}

export default function KeepsakeGroundsView() {
  return (
    <main className="min-h-dvh bg-app p-10 text-ink">
      <h1 className="type-serif text-title">Keepsake grounds</h1>
      <div className="mt-8 flex flex-wrap gap-8">
        {KEEPSAKE_GROUND_IDS.map((g) => (
          <GroundCard key={g} ground={g} />
        ))}
      </div>
    </main>
  );
}
