#!/usr/bin/env node
/**
 * engine-render QA: CPU profile of a lab page (Chrome DevTools Protocol), self time by function.
 *
 *   node scripts/qa/engine-render/profile.mjs "<lab url>" [--wait=8000] [--top=30]
 */
import { chromium } from 'playwright';

const [url, ...rest] = process.argv.slice(2);
if (!url) {
  console.error('usage: node scripts/qa/engine-render/profile.mjs <url> [--wait=8000] [--top=30]');
  process.exit(2);
}
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await cdp.send('Profiler.start');
await page.goto(url, { waitUntil: 'networkidle', timeout: 180000 });
await page.waitForTimeout(Number(flag('wait', '8000')));
const { profile } = await cdp.send('Profiler.stop');
await browser.close();

const byId = new Map(profile.nodes.map((n) => [n.id, n]));
const self = new Map();
const deltas = profile.timeDeltas;
profile.samples.forEach((id, i) => {
  const node = byId.get(id);
  const { functionName, url: src, lineNumber } = node.callFrame;
  const file = src.split('/').pop()?.split('?')[0] ?? '';
  const key = `${functionName || '(anonymous)'} ${file}:${lineNumber + 1}`;
  self.set(key, (self.get(key) ?? 0) + (deltas[i] ?? 0) / 1000);
});
const total = [...self.values()].reduce((a, b) => a + b, 0);
console.log(`total sampled ${total.toFixed(0)} ms`);
[...self.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, Number(flag('top', '30')))
  .forEach(([key, ms]) => console.log(`${ms.toFixed(1).padStart(8)} ms  ${key}`));
