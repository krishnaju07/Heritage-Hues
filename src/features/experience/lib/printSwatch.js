/*
 * What fills a frame outline in the chooser: the visitor's chosen print (from ?print=) when
 * there is one, else a Print Archive swatch per frame as a hint of what it can become.
 */

/**
 * @typedef {{ label: string, image: { src: string, width: number, height: number }|null, color: string|null }} PrintSwatch
 */

/**
 * @param {string|null} printId   an id already checked against the print library
 * @param {{ archive: object[], getPreset: (id: string) => object|null }} sources
 * @returns {PrintSwatch|null}
 */
export function chosenPrintSwatch(printId, { archive, getPreset }) {
  const preset = printId ? getPreset(printId) : null;
  if (!preset) return null;
  const pattern = archive.find((p) => p.printPresetId === printId);
  // Archive prints use the lookbook's own names, as on the slideshow captions.
  const label = pattern ? `Print Archive ${pattern.number} · ${pattern.name}` : preset.name;
  return { label, image: pattern?.image ?? null, color: preset.color ?? null };
}

/** Archive swatch shown on hover for the n-th frame when no print was chosen. */
export function hintSwatch(archive, index) {
  const pattern = archive.length ? archive[index % archive.length] : null;
  return pattern ? { label: pattern.name, image: pattern.image, color: null } : null;
}
