import { describe, expect, it, vi } from 'vitest';
import { loadPresentationLooks, lookNumber, lookSheetMeta, presentationCollection } from './presentationLooks.js';

const garment = { id: 'kurta' };
const getGarment = (id) => (id === 'kurta' ? garment : null);
const project = (id, overrides = {}) => ({ id, name: `Look ${id}`, garmentId: 'kurta', ...overrides });

describe('loadPresentationLooks', () => {
  it('uses only the open project when it is not in a collection', async () => {
    const current = project('prj_current');
    const loadProject = vi.fn();
    const looks = await loadPresentationLooks({ collection: null, currentProject: current, loadProject, getGarment });
    expect(looks).toEqual([{ project: current, garment, meta: lookSheetMeta(current, 0) }]);
    expect(loadProject).not.toHaveBeenCalled();
  });

  it('loads collection looks in order and takes the open one from the editor', async () => {
    const current = project('prj_b', { name: 'Edited in the studio' });
    const stored = { prj_a: project('prj_a'), prj_b: project('prj_b', { name: 'Stale copy' }), prj_c: project('prj_c') };
    const loadProject = vi.fn(async (id) => stored[id]);
    const looks = await loadPresentationLooks({
      collection: { projectIds: ['prj_a', 'prj_b', 'prj_c'] },
      currentProject: current,
      loadProject,
      getGarment,
    });
    expect(looks.map((look) => [look.meta.number, look.meta.title])).toEqual([
      ['01', 'Look prj_a'],
      ['02', 'Edited in the studio'],
      ['03', 'Look prj_c'],
    ]);
    expect(loadProject).toHaveBeenCalledTimes(2);
  });

  it('skips looks that fail to load or have an unknown garment, numbering the rest', async () => {
    const current = project('prj_a');
    const loadProject = vi.fn(async (id) => {
      if (id === 'prj_x') throw new Error('storage');
      return id === 'prj_y' ? project('prj_y', { garmentId: 'cape' }) : project(id);
    });
    const looks = await loadPresentationLooks({
      collection: { projectIds: ['prj_x', 'prj_a', 'prj_y', 'prj_z'] },
      currentProject: current,
      loadProject,
      getGarment,
    });
    expect(looks.map((look) => [look.project.id, look.meta.number])).toEqual([
      ['prj_a', '01'],
      ['prj_z', '02'],
    ]);
  });

  it('stops when the export is cancelled', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      loadPresentationLooks({ collection: null, currentProject: project('prj_a'), loadProject: vi.fn(), getGarment, signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('passes only the number and title, leaving look details (never notes) to the engine', () => {
    const look = { description: 'A wrap bodice.', notes: 'private' };
    expect(lookSheetMeta(project('prj_a', { look }), 2)).toEqual({ number: '03', title: 'Look prj_a' });
  });

  it('stands in a collection named after an unfiled design', () => {
    const unfiled = project('prj_a', { look: { season: 'festive' } });
    expect(presentationCollection(null, unfiled)).toEqual({ name: 'Look prj_a', description: '', season: 'festive' });
    const filed = { id: 'col_x', name: 'Monsoon Edit' };
    expect(presentationCollection(filed, unfiled)).toBe(filed);
  });

  it('pads look numbers', () => {
    expect(lookNumber(0)).toBe('01');
    expect(lookNumber(11)).toBe('12');
  });
});
