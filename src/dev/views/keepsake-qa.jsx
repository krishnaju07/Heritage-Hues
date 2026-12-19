import { useEffect, useState } from 'react';
import { KEEPSAKE_FORMATS, PRINT_DPI, getKeepsakeTemplates } from '@/assets/keepsakes';
import { getSampleLook } from '@/assets/lookbook';
import { exportKeepsake } from '@/engine/keepsake';
import { createResolvers } from '@/engine/motif';
import { createProjectFromSampleLook } from '@/model';
import { getErrorMessage, reportError } from '@/utils';

/*
 * Dev lab: exports every keepsake format × template × tier and checks the
 * files (pixel size, PNG / PDF signatures, 300 dpi stamp on print PNGs).
 * Results land in window.__keepsakeQa for scripts/qa/keepsake-engine/exports.mjs.
 * /lab.html?view=keepsake-qa[&look=05][&run=none]  (run=none: only the export hook, no batch)
 */

const resolvers = createResolvers();

async function headBytes(blob, count) {
  return new Uint8Array(await blob.slice(0, count).arrayBuffer());
}

const ascii = (bytes) => String.fromCharCode(...bytes);

/** Check one export result against its format. */
async function inspect(result, format, tier) {
  const issues = [];
  const expected = tier === 'print' ? format.print : format.digital;
  if (result.width !== expected.width || result.height !== expected.height) issues.push(`size ${result.width}×${result.height}`);
  const png = await headBytes(result.blob, 80);
  if (ascii(png.subarray(1, 4)) !== 'PNG') issues.push('not a PNG');
  const hasPhys = ascii(png).includes('pHYs');
  if (tier === 'print' && !hasPhys) issues.push(`no ${PRINT_DPI} dpi stamp`);
  if (tier === 'print') {
    if (!result.pdf) issues.push('no PDF');
    else if (ascii(await headBytes(result.pdf, 5)) !== '%PDF-') issues.push('PDF signature');
  }
  if (!/^heritage-hues-[a-z0-9-]+\.png$/.test(result.fileName)) issues.push(`file name ${result.fileName}`);
  return issues;
}

async function toBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** Script hook: export one keepsake and hand the files back as base64 (scripts/qa/keepsake-engine/save-export.mjs). */
window.__keepsakeExportOne = async ({ format, template, tier = 'digital', look = '01', background, line = 'Designed by Asha' }) => {
  const project = createProjectFromSampleLook(getSampleLook(look));
  const result = await exportKeepsake({ format, template, project, tier, text: { line }, options: { background } }, { resolvers });
  return {
    fileName: result.fileName,
    png: await toBase64(result.blob),
    pdfFileName: result.pdfFileName ?? null,
    pdf: result.pdf ? await toBase64(result.pdf) : null,
  };
};

function buildJobs() {
  const jobs = [];
  for (const format of KEEPSAKE_FORMATS) {
    for (const template of getKeepsakeTemplates(format.id)) {
      jobs.push({ format, template, tier: 'digital' });
      if (format.print) jobs.push({ format, template, tier: 'print' });
    }
  }
  return jobs;
}

export default function KeepsakeQaView() {
  const [rows, setRows] = useState([]);
  const [state, setState] = useState('running');

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('run') === 'none') {
      setState('idle');
      return undefined;
    }
    let live = true;
    const look = getSampleLook(new URLSearchParams(window.location.search).get('look') ?? '01');
    const project = createProjectFromSampleLook(look);
    const run = async () => {
      const results = [];
      for (const job of buildJobs()) {
        if (!live) return;
        const started = performance.now();
        const row = { format: job.format.id, template: job.template.id, tier: job.tier };
        try {
          const request = { format: job.format.id, template: job.template.id, project, tier: job.tier, text: { line: 'Designed by Asha' } };
          const result = await exportKeepsake(request, { resolvers });
          const issues = await inspect(result, job.format, job.tier);
          Object.assign(row, {
            size: `${result.width}×${result.height}`,
            pngKb: Math.round(result.blob.size / 1024),
            pdfKb: result.pdf ? Math.round(result.pdf.size / 1024) : null,
            ok: issues.length === 0,
            issues,
          });
        } catch (error) {
          reportError(error, 'keepsake qa');
          Object.assign(row, { ok: false, issues: [getErrorMessage(error, String(error?.message ?? error))] });
        }
        row.ms = Math.round(performance.now() - started);
        results.push(row);
        if (live) setRows([...results]);
      }
      window.__keepsakeQa = { done: true, results };
      if (live) setState(results.every((r) => r.ok) ? 'passed' : 'failed');
    };
    run().catch((error) => {
      reportError(error, 'keepsake qa run');
      window.__keepsakeQa = { done: true, results: [], error: String(error?.message ?? error) };
      if (live) setState('failed');
    });
    return () => {
      live = false;
    };
  }, []);

  return (
    <main className="min-h-dvh bg-app p-10 text-ink">
      <h1 className="type-serif text-title">Keepsake export check</h1>
      <p role="status" aria-live="polite" className="mt-2 type-eyebrow text-ink-subtle">
        {state} · {rows.length} exports
      </p>
      <table className="mt-6 w-full text-left text-label tabular">
        <thead className="text-ink-subtle">
          <tr>
            {['Format', 'Template', 'Tier', 'Pixels', 'PNG KB', 'PDF KB', 'ms', 'Result'].map((h) => (
              <th key={h} scope="col" className="border-b border-line py-2 pr-4 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.format}-${r.template}-${r.tier}`} className="border-b border-line">
              <td className="py-1.5 pr-4">{r.format}</td>
              <td className="pr-4">{r.template}</td>
              <td className="pr-4">{r.tier}</td>
              <td className="pr-4">{r.size}</td>
              <td className="pr-4">{r.pngKb}</td>
              <td className="pr-4">{r.pdfKb ?? '—'}</td>
              <td className="pr-4">{r.ms}</td>
              <td className={r.ok ? 'text-success' : 'text-danger'}>{r.ok ? 'ok' : r.issues.join('; ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
