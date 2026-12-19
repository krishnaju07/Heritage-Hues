#!/usr/bin/env node
/**
 * engine-fixes QA: how cooperative is one large export?
 *
 * Runs exportImage (or exportPresentation / exportKeepsake) in a lab page and reports:
 *   - total time, progress events (count, monotonic, largest gap between two events)
 *   - main-thread blocking: longest task and time in tasks over 50 ms (Long Tasks API), plus the
 *     longest gap a 16 ms heartbeat timer saw (what a progress bar / Cancel button would feel)
 *   - with --abort-at=<ms>: abort latency (abort() → promise settles) and the error code
 *   - peak memory of the browser's processes (Windows working set, sampled every ~250 ms)
 *
 *   node scripts/qa/engine-fixes/export-coop.mjs [--kind=image|presentation|keepsake] [--garment=saree]
 *        [--scale=4] [--view=front] [--target=canvas] [--abort-at=1500] [--runs=1]
 */
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const spec = {
  kind: arg('kind', 'image'),
  garment: arg('garment', 'saree'),
  scale: Number(arg('scale', '4')),
  view: arg('view', 'front'),
  target: arg('target', 'canvas'),
  abortAt: Number(arg('abort-at', '0')),
};
const runs = Number(arg('runs', '1'));

const marker = `--hues-coop-${process.pid}-${Date.now()}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [marker] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`);
});
await page.goto(`${BASE}/lab.html?view=engine-render-compare&noop=1`, { waitUntil: 'networkidle', timeout: 180000 });

/** Sample the working set of every chrome.exe whose parent chain reaches the browser process. */
function startMemorySampler(flag) {
  if (process.platform !== 'win32') return { stop: async () => null };
  const script = `
$rootProc = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${flag}*' } | Where-Object { $_.CommandLine -notlike '*--type=*' } | Select-Object -First 1
if (-not $rootProc) { exit }
$root = [int]$rootProc.ProcessId
while ($true) {
  $all = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Select-Object ProcessId, ParentProcessId, WorkingSetSize
  $ids = @{ $root = $true }
  $changed = $true
  while ($changed) { $changed = $false; foreach ($p in $all) { if ($ids.ContainsKey([int]$p.ParentProcessId) -and -not $ids.ContainsKey([int]$p.ProcessId)) { $ids[[int]$p.ProcessId] = $true; $changed = $true } } }
  $sum = 0; foreach ($p in $all) { if ($ids.ContainsKey([int]$p.ProcessId)) { $sum += $p.WorkingSetSize } }
  [Console]::Out.WriteLine($sum); [Console]::Out.Flush()
  Start-Sleep -Milliseconds 200
}`;
  const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { stdio: ['ignore', 'pipe', 'ignore'] });
  const samples = [];
  child.stdout.on('data', (chunk) => {
    for (const line of String(chunk).split(/\r?\n/)) if (/^\d+$/.test(line.trim())) samples.push(Number(line.trim()));
  });
  return {
    async stop() {
      child.kill();
      return samples.length ? { baseline: samples[0], peak: Math.max(...samples), samples: samples.length } : null;
    },
  };
}

for (let run = 1; run <= runs; run += 1) {
  await page.evaluate(() => new Promise((r) => setTimeout(r, 1500)));
  const sampler = startMemorySampler(marker);
  await new Promise((r) => setTimeout(r, 2500));
  const result = await page.evaluate(async (s) => {
    const [{ getGarment }, kit, exp, keepsake, motif, model, lookbook] = await Promise.all([
      import('/src/assets/garments/index.js'),
      import('/src/dev/views/engine-render-kit.js'),
      import('/src/engine/export/index.js'),
      import('/src/engine/keepsake/index.js'),
      import('/src/engine/motif/index.js'),
      import('/src/model/index.js'),
      import('/src/assets/lookbook/index.js'),
    ]);
    const resolvers = motif.createResolvers({ getAsset: () => null });
    const longTasks = [];
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) longTasks.push(entry.duration);
    });
    observer.observe({ type: 'longtask', buffered: false });
    let lastBeat = performance.now();
    let maxBeatGap = 0;
    const beat = setInterval(() => {
      const now = performance.now();
      maxBeatGap = Math.max(maxBeatGap, now - lastBeat);
      lastBeat = now;
    }, 16);
    const events = [];
    const t0 = performance.now();
    const onProgress = (p) => events.push({ t: performance.now() - t0, step: p.step, total: p.total, label: p.label });
    const controller = new AbortController();
    let abortedAt = null;
    if (s.abortAt > 0) {
      setTimeout(() => {
        abortedAt = performance.now();
        controller.abort();
      }, s.abortAt);
    }
    let outcome;
    try {
      if (s.kind === 'image') {
        const garment = getGarment(s.garment);
        const project = kit.withSampleMotifs(kit.labProject(garment), garment, 'front');
        const r = await exp.exportImage({ target: s.target, project, garment, viewId: s.view, scale: s.scale }, { resolvers, onProgress, signal: controller.signal });
        outcome = { ok: true, width: r.width, height: r.height, bytes: r.blob.size };
      } else if (s.kind === 'presentation') {
        const looks = ['kurta', 'shirt', 'saree'].map((id) => {
          const garment = getGarment(id);
          return { project: kit.labProject(garment), garment, meta: { title: id } };
        });
        const r = await exp.exportPresentation({ collection: { name: 'Coop' }, looks, scale: s.scale, resolvers, onProgress, signal: controller.signal });
        outcome = { ok: true, files: r.length, width: r[0].width, height: r[0].height };
      } else {
        const project = model.createProjectFromSampleLook(lookbook.getSampleLook('01'));
        const r = await keepsake.exportKeepsake(
          { format: 'a4-print', template: 'heirloom', project, tier: 'print', text: { line: 'Coop' } },
          { resolvers: motif.createResolvers(), onProgress, signal: controller.signal },
        );
        outcome = { ok: true, width: r.width, height: r.height, pdf: Boolean(r.pdf) };
      }
    } catch (error) {
      outcome = { ok: false, code: error?.code ?? String(error) };
    }
    const settled = performance.now();
    clearInterval(beat);
    await new Promise((r) => setTimeout(r, 50));
    observer.disconnect();
    let monotonic = true;
    let maxEventGap = 0;
    for (let i = 1; i < events.length; i += 1) {
      if (events[i].step < events[i - 1].step || events[i].total !== events[0].total) monotonic = false;
      maxEventGap = Math.max(maxEventGap, events[i].t - events[i - 1].t);
    }
    if (events.length) maxEventGap = Math.max(maxEventGap, events[0].t);
    return {
      outcome,
      totalMs: settled - t0,
      abortLatencyMs: s.abortAt > 0 ? settled - (t0 + s.abortAt) : null,
      abortTimerLateMs: abortedAt ? abortedAt - (t0 + s.abortAt) : null,
      events: events.length,
      lastStep: events.at(-1) ? `${events.at(-1).step}/${events.at(-1).total}` : 'none',
      monotonic,
      maxEventGapMs: maxEventGap,
      longestTaskMs: longTasks.length ? Math.max(...longTasks) : 0,
      longTaskMs: longTasks.reduce((a, b) => a + b, 0),
      longTasksOver200: longTasks.filter((d) => d > 200).length,
      maxHeartbeatGapMs: maxBeatGap,
      labels: [...new Set(events.map((e) => e.label.replace(/\d+/g, '#')))].slice(0, 30),
      timeline: events.map((e, i) => `${(e.t - (events[i - 1]?.t ?? 0)).toFixed(0)}ms → ${e.label}`),
    };
  }, spec);
  const memory = await sampler.stop();
  const mb = (n) => `${Math.round(n / 1048576)} MB`;
  console.log(`run ${run}: ${JSON.stringify(spec)}`);
  console.log(`  outcome           ${JSON.stringify(result.outcome)}`);
  console.log(`  total             ${result.totalMs.toFixed(0)} ms${result.abortLatencyMs != null ? `  · settled ${result.abortLatencyMs.toFixed(0)} ms after the abort was requested (abort timer itself ran ${(result.abortTimerLateMs ?? NaN).toFixed(0)} ms late)` : ''}`);
  console.log(`  progress          ${result.events} events, last ${result.lastStep}, monotonic ${result.monotonic}, largest gap ${result.maxEventGapMs.toFixed(0)} ms`);
  console.log(`  main thread       longest task ${result.longestTaskMs.toFixed(0)} ms · ${result.longTaskMs.toFixed(0)} ms in long tasks · ${result.longTasksOver200} tasks > 200 ms · heartbeat gap ${result.maxHeartbeatGapMs.toFixed(0)} ms`);
  if (memory) console.log(`  memory            peak ${mb(memory.peak)} (baseline ${mb(memory.baseline)}, +${mb(memory.peak - memory.baseline)}, ${memory.samples} samples)`);
  console.log(`  step labels       ${result.labels.join(' | ')}`);
  if (process.argv.includes('--timeline')) console.log(`  timeline (time before each step)
    ${result.timeline.join('\n    ')}`);
}
if (errors.length) console.log(`page errors:\n${[...new Set(errors)].join('\n')}`);
await browser.close();
