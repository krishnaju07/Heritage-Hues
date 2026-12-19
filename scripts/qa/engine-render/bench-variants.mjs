#!/usr/bin/env node
/** engine-render QA: remap inner-loop variants (diagnostic). node scripts/qa/engine-render/bench-variants.mjs */
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto(`${process.env.BASE_URL ?? 'http://localhost:5173'}/lab.html`, { waitUntil: 'networkidle' });
const out = await page.evaluate(() => {
  const w = 1000;
  const h = 1000;
  const src = new Uint8ClampedArray(w * h * 4).map((_, i) => (i % 4 === 3 ? 255 : i % 251));
  const words = new Uint32Array(src.buffer);
  const dst = new Uint32Array(w * h);
  const ox = new Float32Array(w * h).map((_, i) => Math.sin(i * 0.01) * 3);
  const oy = new Float32Array(w * h).map((_, i) => Math.cos(i * 0.013) * 3);
  const time = (label, fn) => {
    fn();
    const t = performance.now();
    fn();
    return [label, performance.now() - t];
  };
  const results = [];
  results.push(time('nearest copy', () => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      let sx = (x + ox[i]) | 0; let sy = (y + oy[i]) | 0;
      sx = sx < 0 ? 0 : sx > w - 1 ? w - 1 : sx; sy = sy < 0 ? 0 : sy > h - 1 ? h - 1 : sy;
      dst[i] = words[sy * w + sx];
    }
  }));
  const lerp = (a, b, f) => {
    const g = 256 - f;
    return (((((a & 0xff00ff) * g + (b & 0xff00ff) * f) >>> 8) & 0xff00ff) | ((((a >>> 8) & 0xff00ff) * g + ((b >>> 8) & 0xff00ff) * f) & 0xff00ff00));
  };
  results.push(time('swar bilinear', () => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      let sx = x + ox[i]; let sy = y + oy[i];
      sx = sx < 0 ? 0 : sx > w - 2 ? w - 2 : sx; sy = sy < 0 ? 0 : sy > h - 2 ? h - 2 : sy;
      const px = sx | 0; const py = sy | 0;
      const k = py * w + px;
      const fx = ((sx - px) * 256) | 0; const fy = ((sy - py) * 256) | 0;
      dst[i] = lerp(lerp(words[k], words[k + 1], fx), lerp(words[k + w], words[k + w + 1], fx), fy);
    }
  }));
  results.push(time('byte bilinear', () => {
    const d8 = new Uint8ClampedArray(dst.buffer);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      let sx = x + ox[i]; let sy = y + oy[i];
      sx = sx < 0 ? 0 : sx > w - 2 ? w - 2 : sx; sy = sy < 0 ? 0 : sy > h - 2 ? h - 2 : sy;
      const px = sx | 0; const py = sy | 0;
      const wx = sx - px; const wy = sy - py;
      const a = (py * w + px) * 4; const b = a + 4; const c = a + w * 4; const d = c + 4;
      const w00 = (1 - wx) * (1 - wy), w10 = wx * (1 - wy), w01 = (1 - wx) * wy, w11 = wx * wy;
      const o = i * 4;
      for (let ch = 0; ch < 4; ch += 1) d8[o + ch] = src[a + ch] * w00 + src[b + ch] * w10 + src[c + ch] * w01 + src[d + ch] * w11;
    }
  }));
  return results;
});
for (const [label, ms] of out) console.log(`${ms.toFixed(1).padStart(8)} ms  ${label}`);
await browser.close();
