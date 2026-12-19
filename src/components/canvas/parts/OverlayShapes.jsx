import { memo } from 'react';
import { Shape } from 'react-konva';
import { ARTBOARD } from '@/constants';

/*
 * Interaction-layer drawings that change during a gesture (guides, marquee)
 * read a mutable ref at draw time, so a drag updates them with one
 * layer.batchDraw() instead of a React render. Line widths are divided by the
 * absolute scale so they stay crisp hairlines at every zoom.
 */

const scaleOf = (shape) => shape.getAbsoluteScale().x || 1;

/**
 * Snap guides. `guidesRef.current` = Array<{ orientation, value, from, to, kind }>.
 * @param {{ guidesRef: { current: object[] }, color: string, centerColor: string }} props
 */
export const GuidesShape = memo(function GuidesShape({ guidesRef, color, centerColor }) {
  return (
    <Shape
      listening={false}
      perfectDrawEnabled={false}
      sceneFunc={(ctx, shape) => {
        const guides = guidesRef.current;
        if (!guides?.length) return;
        const k = 1 / scaleOf(shape);
        ctx.save();
        ctx.setAttr('lineWidth', k);
        for (const g of guides) {
          ctx.setAttr('strokeStyle', g.kind === 'center' ? centerColor : color);
          ctx.setLineDash(g.kind === 'center' ? [4 * k, 3 * k] : []);
          ctx.beginPath();
          if (g.orientation === 'vertical') {
            ctx.moveTo(g.value, g.from);
            ctx.lineTo(g.value, g.to);
          } else {
            ctx.moveTo(g.from, g.value);
            ctx.lineTo(g.to, g.value);
          }
          ctx.stroke();
          // Small ticks at both ends, like a drafting rule.
          ctx.setLineDash([]);
          ctx.beginPath();
          const t = 3 * k;
          if (g.orientation === 'vertical') {
            ctx.moveTo(g.value - t, g.from);
            ctx.lineTo(g.value + t, g.from);
            ctx.moveTo(g.value - t, g.to);
            ctx.lineTo(g.value + t, g.to);
          } else {
            ctx.moveTo(g.from, g.value - t);
            ctx.lineTo(g.from, g.value + t);
            ctx.moveTo(g.to, g.value - t);
            ctx.lineTo(g.to, g.value + t);
          }
          ctx.stroke();
        }
        ctx.restore();
      }}
    />
  );
});

/**
 * Marquee rectangle. `marqueeRef.current` = { x, y, width, height } | null (garment units).
 * @param {{ marqueeRef: { current: object|null }, stroke: string, fill: string }} props
 */
export const MarqueeShape = memo(function MarqueeShape({ marqueeRef, stroke, fill }) {
  return (
    <Shape
      listening={false}
      perfectDrawEnabled={false}
      sceneFunc={(ctx, shape) => {
        const r = marqueeRef.current;
        if (!r || r.width <= 0 || r.height <= 0) return;
        const k = 1 / scaleOf(shape);
        ctx.save();
        ctx.setAttr('fillStyle', fill);
        ctx.fillRect(r.x, r.y, r.width, r.height);
        ctx.setAttr('strokeStyle', stroke);
        ctx.setAttr('lineWidth', k);
        ctx.setLineDash([5 * k, 3 * k]);
        ctx.strokeRect(r.x, r.y, r.width, r.height);
        ctx.restore();
      }}
    />
  );
});

/**
 * Layout grid over the artboard: hairlines every `size` units and a stronger
 * line every fifth; minor lines drop out when they would be denser than 6 px.
 * @param {{ size: number, color: string, majorColor: string }} props
 */
export const GridShape = memo(function GridShape({ size, color, majorColor }) {
  return (
    <Shape
      listening={false}
      perfectDrawEnabled={false}
      sceneFunc={(ctx, shape) => {
        if (!(size > 0)) return;
        const scale = scaleOf(shape);
        const k = 1 / scale;
        const showMinor = size * scale >= 6;
        ctx.save();
        ctx.setAttr('lineWidth', k);
        for (const pass of showMinor ? ['minor', 'major'] : ['major']) {
          ctx.setAttr('strokeStyle', pass === 'major' ? majorColor : color);
          ctx.beginPath();
          for (let i = 0, x = 0; x <= ARTBOARD.width + 0.01; i += 1, x = i * size) {
            if ((i % 5 === 0) !== (pass === 'major')) continue;
            ctx.moveTo(x, 0);
            ctx.lineTo(x, ARTBOARD.height);
          }
          for (let i = 0, y = 0; y <= ARTBOARD.height + 0.01; i += 1, y = i * size) {
            if ((i % 5 === 0) !== (pass === 'major')) continue;
            ctx.moveTo(0, y);
            ctx.lineTo(ARTBOARD.width, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }}
    />
  );
});
