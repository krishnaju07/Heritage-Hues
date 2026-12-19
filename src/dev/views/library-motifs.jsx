import { useMemo, useState } from 'react';
import { MOTIF_CATEGORIES } from '@/constants';
import { MOTIFS, motifsByCategory, searchMotifs } from '@/assets/motifs';
import { FABRIC_SWATCH_ENTRIES, getPalette } from '@/assets/palettes';
import { IVORY, MotifSvg } from './library-preview.jsx';

/*
 * Library lab: every motif large on cloth, grouped by craft family.
 *   /lab.html?view=library-motifs[&theme=dark][&colourway=nocturne][&ground=indigo][&q=lotus]
 */

const CRAFT_NOTES = {
  ajrakh: 'Resist block printing of Sindh and Kutch: geometry in madder and indigo, black outlines, ivory resist lines and dot rows.',
  kalamkari: 'Pen-drawn (kalam) Srikalahasti work: flowing black outlines filled with alizarin, indigo and myrobalan ochre.',
  floral: 'Mughal and Sanganeri florals: buta plants, rosettes and sprays with balanced negative space.',
  paisley: 'The buta, keri and ambi: the mango-seed form in its many Kashmiri and Mughal variations.',
  geometric: 'Tailoring basics: lattices, stripes, checks and dots that butt seamlessly as repeats.',
};

const nocturne = getPalette('look-08-nocturne-drape').colors;
const ochre = getPalette('look-09-ochre-reverie').colors;
const COLOURWAYS = [
  { id: 'default', label: 'Motif dyes', colors: null },
  { id: 'nocturne', label: 'Nocturne · Look 08', colors: { primary: nocturne[2], secondary: nocturne[3], accent: nocturne[6], ink: nocturne[0] } },
  { id: 'ochre', label: 'Ochre Reverie · Look 09', colors: { primary: ochre[0], secondary: ochre[2], accent: ochre[5], ink: ochre[4] } },
];
const swatch = (id) => FABRIC_SWATCH_ENTRIES.find((s) => s.id === id).color;
const GROUNDS = [
  { id: 'ivory', label: 'Ivory', color: IVORY },
  { id: 'indigo', label: 'Indigo', color: swatch('midnight-indigo') },
  { id: 'kohl', label: 'Kohl', color: swatch('kohl') },
];

function ChoiceGroup({ label, options, value, onChange }) {
  return (
    <fieldset className="flex flex-wrap items-center gap-1.5">
      <legend className="type-eyebrow mb-2 w-full text-ink-subtle">{label}</legend>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className="min-h-8 rounded-sm border border-line bg-surface px-3 text-label text-ink-muted transition-colors duration-150 hover:border-line-strong hover:text-ink aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary-text"
        >
          {o.label}
        </button>
      ))}
    </fieldset>
  );
}

function MotifPlate({ motif, colors, ground, index }) {
  return (
    <figure className="group flex flex-col">
      <div className="relative aspect-square overflow-hidden rounded-xs shadow-hairline" style={{ background: ground }}>
        <MotifSvg motif={motif} colors={colors} width="100%" height="100%" className="absolute inset-[9%] h-[82%] w-[82%]" />
      </div>
      <figcaption className="mt-3">
        <p className="flex items-baseline gap-2">
          <span className="tabular text-micro text-ink-subtle">{String(index + 1).padStart(2, '0')}</span>
          <span className="type-serif text-lede leading-tight">{motif.name}</span>
        </p>
        <p className="mt-0.5 text-micro text-ink-subtle">
          {motif.id}
          {motif.tileable && <span className="type-eyebrow ml-2 text-accent-text">Repeat tile</span>}
        </p>
        <p className="mt-2 text-label text-ink-muted">{motif.origin}</p>
        <p className="mt-2 flex flex-wrap gap-1">
          {motif.tags.slice(0, 5).map((t) => (
            <span key={t} className="rounded-xs border border-line px-1.5 text-micro text-ink-subtle">
              {t}
            </span>
          ))}
        </p>
      </figcaption>
    </figure>
  );
}

export default function LibraryMotifsView() {
  const params = new URLSearchParams(window.location.search);
  const [colourway, setColourway] = useState(params.get('colourway') ?? 'default');
  const [groundId, setGroundId] = useState(params.get('ground') ?? 'ivory');
  const [query, setQuery] = useState(params.get('q') ?? '');
  const colors = COLOURWAYS.find((c) => c.id === colourway)?.colors ?? null;
  const ground = GROUNDS.find((g) => g.id === groundId)?.color ?? IVORY;
  const matches = useMemo(() => new Set(searchMotifs(query).map((m) => m.id)), [query]);

  return (
    <main className="min-h-dvh bg-app text-ink">
      <header className="border-b border-line px-10 pb-8 pt-12">
        <p className="type-eyebrow text-accent-text">Heritage Hues Atelier · Library</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-8">
          <div>
            <h1 className="type-serif text-display">
              The <em>motif</em> archive
            </h1>
            <p className="mt-4 max-w-[62ch] text-lede text-ink-muted">
              {MOTIFS.length} original motifs in five craft families, each drawn as layered vector shapes with four dye
              slots: primary, secondary, accent and ink.
            </p>
          </div>
          <div className="grid gap-5">
            <ChoiceGroup label="Colourway" options={COLOURWAYS} value={colourway} onChange={setColourway} />
            <ChoiceGroup label="Ground" options={GROUNDS} value={groundId} onChange={setGroundId} />
            <label className="grid gap-2">
              <span className="type-eyebrow text-ink-subtle">Search</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="lotus, star, peacock…"
                className="min-h-8 rounded-sm border border-line bg-sunken px-3 text-body placeholder:text-ink-subtle"
              />
            </label>
          </div>
        </div>
      </header>

      {MOTIF_CATEGORIES.map((category, ci) => {
        const motifs = motifsByCategory(category.id).filter((m) => matches.has(m.id));
        if (motifs.length === 0) return null;
        return (
          <section key={category.id} className="grid gap-10 border-b border-line px-10 py-12 lg:grid-cols-[15rem_1fr]">
            <div className="lg:sticky lg:top-8 lg:self-start">
              <p className="type-serif text-title text-accent-text">{['I', 'II', 'III', 'IV', 'V'][ci]}</p>
              <h2 className="type-serif mt-2 text-heading">{category.label}</h2>
              <p className="mt-3 text-body text-ink-muted">{CRAFT_NOTES[category.id]}</p>
              <p className="type-eyebrow mt-4 text-ink-subtle">{motifs.length} motifs</p>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
              {motifs.map((motif, i) => (
                <MotifPlate key={motif.id} motif={motif} colors={colors} ground={ground} index={i} />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
