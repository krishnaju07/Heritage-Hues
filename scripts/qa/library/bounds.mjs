#!/usr/bin/env node
/**
 * Library QA: report shapes whose path coordinates leave the motif viewBox.
 *   node scripts/qa/library/bounds.mjs <module path under src/assets/motifs> [exportName]
 */
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [file, only] = process.argv.slice(2);
const mod = await import(pathToFileURL(resolve('src/assets/motifs', file)).href);
for (const [name, motif] of Object.entries(mod)) {
  if (!motif?.shapes || (only && name !== only)) continue;
  const [w, h] = motif.size;
  motif.shapes.forEach((s, i) => {
    const nums = s.d.match(/-?\d+\.?\d*/g).map(Number);
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k + 1 < nums.length; k += 2) {
      x0 = Math.min(x0, nums[k]);
      x1 = Math.max(x1, nums[k]);
      y0 = Math.min(y0, nums[k + 1]);
      y1 = Math.max(y1, nums[k + 1]);
    }
    if (x0 < 0 || y0 < 0 || x1 > w || y1 > h) console.log(`${motif.id} #${i} ${s.fill}/${s.stroke ?? '-'} x ${x0}..${x1} y ${y0}..${y1} (box ${w}x${h})`);
  });
}
