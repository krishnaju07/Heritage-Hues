import { describe, expect, it, vi } from 'vitest';
import { notifyProjectSaved, onProjectSaved } from './projectSaves.js';

describe('project save notifications', () => {
  it('reach every listener, survive a throwing one, and stop after unsubscribe', () => {
    const seen = [];
    const broken = onProjectSaved(() => {
      throw new Error('listener bug');
    });
    const off = onProjectSaved((stored) => seen.push(stored.id));
    notifyProjectSaved({ id: 'prj_aaaaaa' });
    off();
    broken();
    notifyProjectSaved({ id: 'prj_bbbbbb' });
    expect(seen).toEqual(['prj_aaaaaa']);
  });

  it('ignore non-records and non-function listeners', () => {
    const listener = vi.fn();
    const off = onProjectSaved(listener);
    notifyProjectSaved(null);
    notifyProjectSaved('prj_aaaaaa');
    expect(listener).not.toHaveBeenCalled();
    off();
    expect(onProjectSaved(null)).toBeTypeOf('function');
  });
});
