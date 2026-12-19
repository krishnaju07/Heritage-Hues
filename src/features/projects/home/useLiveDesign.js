import { useMemo } from 'react';
import { getGarment } from '@/assets/garments';
import { applyPrintPreset, createProject } from '@/model';
import { reportError } from '@/utils';

/** Region groups that carry the main fabric; trims keep the garment's own colours. */
const PRINTED_GROUPS = new Set(['body', 'drape', 'sleeves']);

/**
 * A throwaway in-memory design for the Home live preview: `garmentId` dressed in an archive
 * print preset on its body, drape and sleeve regions. Never saved.
 *
 * @param {string} garmentId
 * @param {string|null} presetId   e.g. 'archive-04'
 * @returns {object|null} Project, or null if the garment is unknown
 */
export function buildLiveDesign(garmentId, presetId) {
  const garment = getGarment(garmentId);
  if (!garment) return null;
  let project = createProject({ garmentId, name: `${garment.name} preview` });
  if (!presetId) return project;
  for (const region of garment.regions) {
    if (PRINTED_GROUPS.has(region.group)) project = applyPrintPreset(project, region.id, presetId);
  }
  return project;
}

/* One stable document per garment + print, so the preview renderer's cache (keyed by project id
   and updatedAt) is reused when the cycle comes round again. 10 prints x a few garments: tiny. */
const designs = new Map();

function liveDesignFor(garmentId, presetId) {
  const key = `${garmentId}|${presetId ?? ''}`;
  if (!designs.has(key)) designs.set(key, buildLiveDesign(garmentId, presetId));
  return designs.get(key);
}

/** Cached live design; failures are logged and render nothing rather than crash Home. */
export function useLiveDesign(garmentId, presetId) {
  return useMemo(() => {
    try {
      return liveDesignFor(garmentId, presetId);
    } catch (error) {
      reportError(error, 'home live design');
      return null;
    }
  }, [garmentId, presetId]);
}
