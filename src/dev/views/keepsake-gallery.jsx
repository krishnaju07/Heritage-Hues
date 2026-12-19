import { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { getGarment } from '@/assets/garments';
import { KEEPSAKE_FORMATS, getKeepsakeTemplates } from '@/assets/keepsakes';
import { getSampleLook } from '@/assets/lookbook';
import { Button } from '@/components/common';
import { useDebouncedCallback } from '@/hooks';
import { downloadBlob } from '@/engine/export';
import { exportKeepsake, renderKeepsakePreview } from '@/engine/keepsake';
import { createResolvers } from '@/engine/motif';
import { createProject, createProjectFromSampleLook } from '@/model';
import { getErrorMessage, reportError } from '@/utils';

/*
 * Dev lab: every keepsake format × template for real projects (lookbook
 * remixes plus fresh garments), digital and print tiers, each downloadable.
 * /lab.html?view=keepsake-gallery[&theme=dark][&design=look-05][&format=postcard][&tier=print][&ground=charcoal][&h=640]
 */

const resolvers = createResolvers();
const SAMPLE_LOOKS = ['01', '05', '08'];
const FRESH_GARMENTS = ['saree', 'lehenga', 'dupatta'];
const params = new URLSearchParams(window.location.search);
const CARD_HEIGHT = Math.min(1400, Math.max(160, Number(params.get('h')) || 300));

function buildProjects() {
  const out = [];
  for (const number of SAMPLE_LOOKS) {
    const look = getSampleLook(number);
    if (!look) continue;
    try {
      out.push({ id: `look-${number}`, label: `Look ${number} — ${look.title}`, project: createProjectFromSampleLook(look) });
    } catch (error) {
      reportError(error, `keepsake gallery: remix look ${number}`);
    }
  }
  for (const garmentId of FRESH_GARMENTS) {
    if (!getGarment(garmentId)) continue;
    const project = createProject({ garmentId });
    out.push({ id: `new-${garmentId}`, label: `New ${getGarment(garmentId).name.toLowerCase()}`, project });
  }
  return out;
}

/** Previews render one at a time so the page stays responsive. */
let queue = Promise.resolve();
const enqueue = (job) => {
  queue = queue.then(job, job);
  return queue;
};

function KeepsakeCard({ request, format, template }) {
  const canvasRef = useRef(null);
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const size = request.tier === 'print' ? format.print : format.digital;
  const aspect = size.width / size.height;
  const cssWidth = Math.round(CARD_HEIGHT * aspect);

  useEffect(() => {
    const controller = new AbortController();
    const width = Math.round(cssWidth * Math.min(2, window.devicePixelRatio || 1));
    setStatus('loading');
    enqueue(async () => {
      if (controller.signal.aborted) return;
      try {
        await renderKeepsakePreview(request, { width, resolvers, canvas: canvasRef.current, signal: controller.signal });
        if (!controller.signal.aborted) setStatus('ready');
      } catch (error) {
        if (controller.signal.aborted) return;
        reportError(error, 'keepsake preview');
        setMessage(getErrorMessage(error));
        setStatus('error');
      }
    });
    return () => controller.abort();
  }, [request, cssWidth]);

  const download = async () => {
    setBusy(true);
    setMessage('');
    try {
      const result = await exportKeepsake(request, { resolvers });
      downloadBlob(result.blob, result.fileName);
      if (result.pdf) downloadBlob(result.pdf, result.pdfFileName);
      setMessage(`Saved ${result.width} × ${result.height}${result.pdf ? ' + PDF' : ''}`);
    } catch (error) {
      reportError(error, 'keepsake export');
      setMessage(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <figure className="flex shrink-0 flex-col gap-3" style={{ width: Math.max(cssWidth, 150) }}>
      <div className="relative bg-sunken shadow-panel" style={{ width: cssWidth, height: CARD_HEIGHT }}>
        <canvas ref={canvasRef} aria-label={`${template.name} ${format.name}`} className="block h-full w-full" />
        {status === 'loading' && <p className="absolute inset-0 grid place-items-center type-eyebrow text-ink-subtle">Rendering…</p>}
      </div>
      <figcaption className="flex flex-col gap-2">
        <span className="type-serif text-body text-ink">{template.name}</span>
        <Button size="sm" variant="secondary" icon={Download} loading={busy} disabled={status !== 'ready'} onClick={download}>
          {request.tier === 'print' ? 'PNG + PDF' : 'PNG'}
        </Button>
        <span role="status" aria-live="polite" className="text-micro text-ink-muted">
          {status === 'error' ? `Preview failed: ${message}` : message}
        </span>
      </figcaption>
    </figure>
  );
}

function Choice({ legend, name, value, options, onChange }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="type-eyebrow text-ink-subtle">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-8 cursor-pointer items-center gap-2 rounded-sm border border-line bg-surface px-3 text-label has-checked:border-primary has-checked:text-primary-text"
          >
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function KeepsakeGalleryView() {
  const projects = useMemo(buildProjects, []);
  const [projectId, setProjectId] = useState(params.get('design') ?? projects[0]?.id ?? '');
  const [tier, setTier] = useState(params.get('tier') === 'print' ? 'print' : 'digital');
  const [background, setBackground] = useState(params.get('ground') === 'charcoal' ? 'charcoal' : 'paper');
  const [draft, setDraft] = useState({ title: '', line: 'Designed by Asha' });
  const [text, setText] = useState(draft);
  // Previews re-render a beat after typing stops, not on every key.
  const commitText = useDebouncedCallback(setText, 450);
  const editText = (patch) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    commitText(next);
  };
  const [onlyFormat, setOnlyFormat] = useState(params.get('format') ?? 'all');
  const entry = projects.find((p) => p.id === projectId) ?? projects[0];
  const formats = KEEPSAKE_FORMATS.filter((f) => (tier === 'print' ? f.print : true)).filter((f) => onlyFormat === 'all' || f.id === onlyFormat);

  if (!entry) {
    return <p className="p-10 text-body text-ink-muted">No garments are available yet.</p>;
  }

  return (
    <main className="min-h-dvh bg-app px-6 py-10 text-ink md:px-12">
      <header className="flex flex-col gap-2">
        <p className="type-eyebrow text-accent-text">Keepsake engine · lab</p>
        <h1 className="type-serif text-title">Keepsake gallery</h1>
        <p className="max-w-[65ch] text-body text-ink-muted">
          Every format and template for a real design. Print tier is 300 dpi with 3 mm bleed (PNG + PDF with crop marks); the
          digital tier carries the brand mark.
        </p>
      </header>

      <section aria-label="Gallery settings" className="mt-8 flex flex-wrap items-end gap-6 border-y border-line py-5">
        <label className="flex flex-col gap-2">
          <span className="type-eyebrow text-ink-subtle">Design</span>
          <select className="min-h-8 rounded-sm border border-line bg-sunken px-2 text-body" value={entry.id} onChange={(e) => setProjectId(e.target.value)}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className="type-eyebrow text-ink-subtle">Format</span>
          <select className="min-h-8 rounded-sm border border-line bg-sunken px-2 text-body" value={onlyFormat} onChange={(e) => setOnlyFormat(e.target.value)}>
            <option value="all">All formats</option>
            {KEEPSAKE_FORMATS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <Choice legend="Tier" name="tier" value={tier} onChange={setTier} options={[{ value: 'digital', label: 'Digital (free)' }, { value: 'print', label: 'Print 300 dpi' }]} />
        <Choice legend="Ground" name="ground" value={background} onChange={setBackground} options={[{ value: 'paper', label: 'Ivory' }, { value: 'charcoal', label: 'Charcoal' }]} />
        <label className="flex flex-col gap-2">
          <span className="type-eyebrow text-ink-subtle">Title</span>
          <input className="min-h-8 rounded-sm border border-line bg-sunken px-2 text-body" value={draft.title} placeholder={entry.project.name} onChange={(e) => editText({ title: e.target.value })} />
        </label>
        <label className="flex flex-col gap-2">
          <span className="type-eyebrow text-ink-subtle">Personal line</span>
          <input className="min-h-8 rounded-sm border border-line bg-sunken px-2 text-body" value={draft.line} onChange={(e) => editText({ line: e.target.value })} />
        </label>
      </section>

      {formats.map((format) => (
        <FormatRow key={`${entry.id}-${format.id}`} format={format} project={entry.project} tier={tier} background={background} text={text} />
      ))}
    </main>
  );
}

function FormatRow({ format, project, tier, background, text }) {
  const templates = useMemo(() => getKeepsakeTemplates(format.id), [format.id]);
  const requests = useMemo(
    () => templates.map((template) => ({ format: format.id, template: template.id, project, tier, text, options: { background } })),
    [templates, format.id, project, tier, text, background],
  );
  return (
    <section className="mt-10" aria-labelledby={`fmt-${format.id}`}>
      <div className="flex items-baseline gap-4 border-b border-line pb-2">
        <h2 id={`fmt-${format.id}`} className="type-serif text-heading">
          {format.name}
        </h2>
        <span className="type-eyebrow text-ink-subtle">{format.sizeLabel}</span>
      </div>
      <div className="scrollbar-thin mt-5 flex gap-8 overflow-x-auto pb-4">
        {templates.map((template, i) => (
          <KeepsakeCard key={template.id} request={requests[i]} format={format} template={template} />
        ))}
      </div>
    </section>
  );
}
