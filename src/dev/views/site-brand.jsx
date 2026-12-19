import { BrandLockup, BrandMark } from '@/components/brand';

const SIZES = [16, 20, 24, 32, 48, 64];

/** Lab: the Nilaya Creative mark at every target size, both variants, and the three lockups. */
export default function SiteBrandView() {
  return (
    <main className="min-h-dvh bg-app p-10 text-ink">
      <p className="type-eyebrow text-accent-text">Brand</p>
      <h1 className="type-serif text-title text-headline">Mark and lockup</h1>
      <section className="mt-8 flex flex-wrap items-end gap-8">
        {SIZES.map((size) => (
          <figure key={size} className="grid justify-items-center gap-2">
            <BrandMark size={size} title={`Mark at ${size}px`} />
            <figcaption className="text-label text-ink-subtle tabular">{size}</figcaption>
          </figure>
        ))}
      </section>
      <section className="mt-8 flex flex-wrap items-end gap-8 text-primary-text">
        {SIZES.map((size) => (
          <BrandMark key={size} size={size} variant="mono" />
        ))}
      </section>
      <section className="mt-10 grid gap-8">
        <BrandLockup size="sm" />
        <BrandLockup size="md" />
        <BrandLockup size="lg" />
        <div className="rounded-md bg-surface p-6">
          <BrandLockup size="md" showMark={false} />
        </div>
      </section>
    </main>
  );
}
