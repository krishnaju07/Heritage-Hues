import { Palette, Shirt, SwatchBook } from 'lucide-react';
import { SEASONS } from '@/constants';
import { getGarment } from '@/assets/garments';
import { SAMPLE_COLLECTION, STUDIO_EXTRAS } from '@/assets/lookbook';
import { cn } from '@/utils';

/*
 * Lab: the built-in sample collection as editorial spreads modelled on the PDF pages
 * (hero plate, portrait with FABRIC / DETAILS beside it, detail and walk plates, gold
 * season tag), plus the Print Archive, the studio extras and the closing page.
 */

const seasonLabel = (id) => SEASONS.find((s) => s.id === id)?.label ?? id;
const garmentLabel = (id) => getGarment(id)?.name ?? id.replace(/-/g, ' ');

function Plate({ image, className, style, eager = false }) {
  return (
    <figure
      className={cn('overflow-hidden rounded-xs bg-sunken shadow-hairline', className)}
      style={style}
    >
      <img
        src={image.src}
        width={image.width}
        height={image.height}
        alt={image.alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="h-full w-full object-cover"
      />
    </figure>
  );
}

function SpecList({ label, items }) {
  return (
    <div>
      <p className="type-eyebrow text-accent-text">{label}</p>
      <ul className="mt-2 grid gap-1 text-body text-ink">
        {items.map((item) => (
          <li key={item} className="border-b border-line pb-1 last:border-b-0">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PaletteChips({ colors }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Colour story">
      {colors.map((color) => (
        <li
          key={color}
          title={color}
          className="size-5 rounded-xs shadow-hairline"
          style={{ background: color }}
        />
      ))}
    </ul>
  );
}

function RemixNote({ remix }) {
  return (
    <div className="grid content-start gap-3 self-start rounded-md border border-line bg-surface p-4">
      <p className="type-eyebrow flex items-center gap-2 text-ink-subtle">
        <Shirt aria-hidden className="size-3.5" /> Remix in the studio
      </p>
      <p className="text-body">
        <span className="font-medium capitalize">{garmentLabel(remix.garmentId)}</span>
        {remix.printPresetId ? (
          <span className="text-ink-muted">
            {' '}
            · print from Archive {remix.printPresetId.slice(-2)}
          </span>
        ) : null}
      </p>
      <PaletteChips colors={remix.design.palette} />
    </div>
  );
}

function LookSpread({ look, flip }) {
  const { images } = look;
  return (
    <article
      aria-labelledby={`look-${look.number}`}
      className="grid gap-8 border-t border-line py-14 lg:grid-cols-12 lg:gap-10"
    >
      <Plate
        image={images.hero}
        style={{ aspectRatio: `${images.hero.width} / ${images.hero.height}` }}
        className={cn(
          'mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none lg:self-start',
          flip && 'lg:order-2',
        )}
      />
      <div className="grid content-start gap-8 lg:col-span-7">
        <header>
          <div className="flex items-baseline justify-between gap-6">
            <p className="type-eyebrow text-ink-subtle">Look {look.number}</p>
            <p className="type-serif text-label tracking-[0.14em] text-accent-text uppercase">
              {seasonLabel(look.season)}
            </p>
          </div>
          <h2 id={`look-${look.number}`} className="type-serif mt-2 text-title">
            {look.title}
          </h2>
          <p className="mt-4 max-w-[62ch] text-lede text-ink-muted">{look.description}</p>
        </header>
        <div className="grid gap-6 sm:grid-cols-[1.6fr_1fr]">
          <Plate image={images.portrait} className="aspect-[4/3]" />
          <div className="grid content-start gap-6">
            <SpecList label="Fabric" items={look.fabric} />
            <SpecList label="Details" items={look.details} />
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-[1fr_1fr_1.1fr]">
          <Plate image={images.detail} className="aspect-[4/5]" />
          <Plate image={images.walk} className="aspect-[4/5]" />
          <RemixNote remix={look.remix} />
        </div>
      </div>
    </article>
  );
}

function Cover() {
  const strip = SAMPLE_COLLECTION.archive.slice(0, 6);
  return (
    <header className="grid gap-10 pt-16 pb-14 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <p className="type-eyebrow text-accent-text">{SAMPLE_COLLECTION.series}</p>
        <h1 className="type-serif mt-4 text-display">
          Where <em>Ajrakh</em>
          <br /> Meets Kalamkari
        </h1>
        <p className="type-serif mt-5 text-heading text-ink-muted italic">
          {SAMPLE_COLLECTION.subtitle}
        </p>
        <p className="mt-6 max-w-[60ch] text-lede">{SAMPLE_COLLECTION.intro}</p>
        <p className="mt-6 text-label text-ink-subtle">
          By <span className="font-medium text-ink">{SAMPLE_COLLECTION.designer}</span> ·{' '}
          {SAMPLE_COLLECTION.looks.length} looks · {SAMPLE_COLLECTION.archive.length} archive prints
        </p>
      </div>
      <ul
        className="grid grid-cols-3 gap-2 self-end lg:col-span-5"
        aria-label="From the Print Archive"
      >
        {strip.map((pattern) => (
          <li key={pattern.number}>
            <Plate image={pattern.image} className="aspect-square" eager />
          </li>
        ))}
      </ul>
    </header>
  );
}

function PrintArchive() {
  return (
    <section aria-labelledby="print-archive" className="border-t border-line py-14">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 id="print-archive" className="type-serif text-title text-accent-text">
          The Print Archive
        </h2>
        <p className="flex items-center gap-2 text-label text-ink-subtle">
          <SwatchBook aria-hidden className="size-4" /> Recreated as vector presets archive-01 … 10
        </p>
      </div>
      <ol className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {SAMPLE_COLLECTION.archive.map((pattern) => (
          <li key={pattern.number}>
            <p className="type-serif text-body">{pattern.caption}</p>
            <Plate image={pattern.image} className="mt-2 aspect-[16/15] shadow-panel" />
            <p className="mt-2 text-label text-ink-muted">{pattern.name}</p>
            <p className="text-micro text-ink-subtle tabular">{pattern.printPresetId}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function StudioExtras() {
  return (
    <section aria-labelledby="studio-extras" className="border-t border-line py-14">
      <p className="type-eyebrow text-ink-subtle">Beyond the ten looks</p>
      <h2 id="studio-extras" className="type-serif mt-2 text-title">
        Studio extras
      </h2>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        {STUDIO_EXTRAS.map((extra) => (
          <article key={extra.id} className="grid grid-cols-[8rem_1fr] gap-5">
            <Plate image={extra.image} className="aspect-square" />
            <div className="grid content-start gap-2">
              <h3 className="type-serif text-heading">{extra.title}</h3>
              <p className="text-body text-ink-muted">{extra.description}</p>
              <p className="flex items-center gap-2 text-label text-ink-subtle capitalize">
                <Palette aria-hidden className="size-3.5" /> {garmentLabel(extra.remix.garmentId)} ·
                Archive {extra.archiveNumber}
              </p>
              <PaletteChips colors={extra.remix.design.palette} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Closing() {
  const { closingParts, designer } = SAMPLE_COLLECTION;
  return (
    <footer className="grid gap-4 border-t border-line pt-20 pb-24 lg:grid-cols-12">
      <p className="type-serif text-display lg:col-span-9">{closingParts.title}</p>
      <p className="max-w-[48ch] text-lede text-ink-muted lg:col-span-6">{closingParts.line}</p>
      <p className="type-serif mt-8 text-heading italic lg:col-span-12">
        {closingParts.signoff} <span className="text-accent-text not-italic">{designer}</span>
      </p>
    </footer>
  );
}

/** Lab view: the sample collection, archive, extras and closing. */
export default function LookbookGalleryView() {
  return (
    <main className="paper-grain min-h-dvh bg-app text-ink">
      <div className="mx-auto max-w-[90rem] px-6 sm:px-10 lg:px-16">
        <Cover />
        <PrintArchive />
        {SAMPLE_COLLECTION.looks.map((look, index) => (
          <LookSpread key={look.number} look={look} flip={index % 2 === 1} />
        ))}
        <StudioExtras />
        <Closing />
      </div>
    </main>
  );
}
