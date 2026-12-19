/**
 * "The Print Archive" (PDF page 2): the ten swatches with their "Pattern 0X" captions, in gold
 * serif. Read-only; the prints themselves live in the Atelier's library under Prints.
 *
 * @param {{ archive: Array<{ number: string, caption: string, name: string, image: object }> }} props
 */
export function PrintArchiveSection({ archive }) {
  return (
    <section
      id="print-archive"
      aria-labelledby="print-archive-title"
      className="scroll-mt-24 border-t border-line py-16 md:py-20"
    >
      <div className="grid gap-8 md:grid-cols-12">
        <header className="md:col-span-4">
          <h2 id="print-archive-title" className="type-serif text-title text-headline">
            The Print Archive
          </h2>
          <p className="mt-4 max-w-sm text-body text-ink-muted">
            The ten prints behind the collection, recreated as editable vector repeats. Find them in
            the Atelier under Prints, ready to lay on any garment.
          </p>
        </header>
        <ol className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 md:col-span-8 lg:grid-cols-5">
          {archive.map((pattern) => (
            <li key={pattern.number}>
              <figure className="grid gap-2">
                <figcaption className="order-1 text-center">
                  <span className="type-serif block text-body">{pattern.caption}</span>
                  <span className="block text-label text-ink-subtle">{pattern.name}</span>
                </figcaption>
                <img
                  src={pattern.image.src}
                  width={pattern.image.width}
                  height={pattern.image.height}
                  alt={pattern.image.alt}
                  loading="lazy"
                  decoding="async"
                  className="order-2 aspect-square w-full rounded-xs object-cover shadow-panel"
                />
              </figure>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
