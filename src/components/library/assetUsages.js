/*
 * Where an uploaded asset is used in a design, so deleting the upload can take
 * its prints, border layers and placed motifs off the garment first (a design
 * must never point at an upload that no longer exists).
 */

const usesAsset = (source, assetId) => source?.kind === 'asset' && source.assetId === assetId;

/**
 * @param {object|null} project
 * @param {string} assetId
 * @returns {{ motifs: { front: string[], back: string[] }, prints: Array<{ regionId: string, layerId: string }>,
 *   borders: Array<{ slotId: string, layerId: string }>, count: number }}
 */
export function findAssetUsages(project, assetId) {
  const motifs = { front: [], back: [] };
  const prints = [];
  const borders = [];
  if (project && typeof assetId === 'string') {
    for (const view of ['front', 'back']) {
      for (const motif of project.motifs?.[view] ?? []) {
        if (usesAsset(motif.source, assetId)) motifs[view].push(motif.id);
      }
    }
    for (const [regionId, style] of Object.entries(project.regions ?? {})) {
      for (const layer of style?.prints ?? []) {
        if (usesAsset(layer.source, assetId)) prints.push({ regionId, layerId: layer.id });
      }
    }
    for (const [slotId, style] of Object.entries(project.borders ?? {})) {
      for (const layer of style?.layers ?? []) {
        if (usesAsset(layer.source, assetId)) borders.push({ slotId, layerId: layer.id });
      }
    }
  }
  return {
    motifs,
    prints,
    borders,
    count: motifs.front.length + motifs.back.length + prints.length + borders.length,
  };
}
