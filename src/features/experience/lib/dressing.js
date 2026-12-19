/*
 * What the visitor brought from the lookbook (?look= and/or ?print=) and how the frame
 * chooser shows it: a swatch that fills every outline and one line naming it. Without either,
 * each outline gets a Print Archive swatch on hover as a hint of what it can become.
 * The studio applies a print over a look's own print, so a print also wins the swatch here.
 */

/**
 * @typedef {{ image: { src: string, width: number, height: number }|null, color: string|null }} Swatch
 * @typedef {{ swatch: Swatch, line: string }} Dressing
 */

const archiveLabel = (pattern) => `Print Archive ${pattern.number} · ${pattern.name}`;
const lookLabel = (look) => `Look ${look.number} — ${look.title}`;

/**
 * @param {{ lookNumber: string|null, printId: string|null }} chosen  ids already validated
 * @param {{ archive: object[], getLook: (n: string) => object|null, getPreset: (id: string) => object|null }} sources
 * @returns {Dressing|null}
 */
export function describeDressing({ lookNumber, printId }, { archive, getLook, getPreset }) {
  const look = lookNumber ? getLook(lookNumber) : null;
  const preset = printId ? getPreset(printId) : null;
  const printPattern = preset ? archive.find((p) => p.printPresetId === printId) : null;
  // Archive prints use the lookbook's own names, as on the slideshow captions.
  const printName = printPattern ? archiveLabel(printPattern) : preset?.name;

  if (preset) {
    return {
      swatch: { image: printPattern?.image ?? null, color: preset.color ?? null },
      line: look ? `With the colours of ${lookLabel(look)} and ${printName}` : `With your print, ${printName}`,
    };
  }
  if (look) {
    const lookPattern = archive.find((p) => p.printPresetId === look.remix?.printPresetId);
    // A look without an archive print shows its own fabric (the detail photograph).
    return {
      swatch: { image: lookPattern?.image ?? look.images?.detail ?? null, color: null },
      line: `With the print and colours of ${lookLabel(look)}`,
    };
  }
  return null;
}

/** Archive swatch shown on hover for the n-th frame when nothing was chosen. */
export function hintSwatch(archive, index) {
  const pattern = archive.length ? archive[index % archive.length] : null;
  return pattern ? { image: pattern.image, color: null } : null;
}
