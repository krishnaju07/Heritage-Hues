import { describe, expect, it } from 'vitest';
import { FRAME_IDS, getGarment } from '@/assets/garments';
import { REALISM_DEFAULT } from '@/constants';
import { createProject } from './factories.js';

describe('createProject honours garment realism and stage defaults', () => {
  it('gives keepsake frames their own realism and stage', () => {
    for (const id of FRAME_IDS) {
      const garment = getGarment(id);
      const project = createProject({ garmentId: id });
      expect(project.realism.folds).toBe(garment.defaults.realism.folds);
      expect(project.realism.sheen).toBe(garment.defaults.realism.sheen);
      expect(project.stage.background).toBe(garment.defaults.stage.background);
    }
  });

  it('keeps the global realism default for garments without their own', () => {
    const project = createProject({ garmentId: 'kurta' });
    if (!getGarment('kurta').defaults?.realism) expect(project.realism).toEqual({ ...REALISM_DEFAULT });
  });
});
