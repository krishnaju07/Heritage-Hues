import { describe, expect, it, vi } from 'vitest';
import { CAPS } from '@/constants';
import { createProject } from '../factories.js';
import * as ops from '../operations.js';
import { motifBounds } from './arrange.js';

vi.mock('@/assets/garments', () => import('../__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('../__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('../__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('../__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('../__fixtures__/textures.js'));

const peacock = { kind: 'motif', motifId: 'kalamkari-peacock' };

/** Project with motifs a, b, c, d on the front at x = 100, 200, 300, 400. */
function withFour() {
  let project = createProject({ garmentId: 'kurta' });
  ['a', 'b', 'c', 'd'].forEach((letter, i) => {
    project = ops.addMotif(project, 'front', {
      id: `mtf_${letter.repeat(6)}`,
      x: 100 * (i + 1),
      y: 500,
      width: 40,
      height: 40,
    });
  });
  return project;
}
const A = 'mtf_aaaaaa';
const B = 'mtf_bbbbbb';
const C = 'mtf_cccccc';
const D = 'mtf_dddddd';
const order = (project, view = 'front') => project.motifs[view].map((m) => m.id);

describe('add / update / remove', () => {
  it('addMotif places on top and respects the cap', () => {
    let project = createProject({ garmentId: 'kurta' });
    project = ops.addMotif(project, 'front', { source: peacock, x: 10 });
    expect(project.motifs.front[0]).toMatchObject({ name: 'Peacock', x: 10 });
    expect(project.motifs.back).toEqual([]);
    expect(ops.addMotif(project, 'side', {})).toBe(project);
    expect(ops.addMotif(project, 'front', { source: { kind: 'motif', motifId: 'nope' } })).toBe(
      project,
    );
    const existing = project.motifs.front[0].id;
    const collided = ops.addMotif(project, 'back', { id: existing });
    expect(collided.motifs.back[0].id).not.toBe(existing);
    for (let i = 0; i < CAPS.motifsPerView; i += 1) project = ops.addMotif(project, 'front', {});
    expect(project.motifs.front).toHaveLength(CAPS.motifsPerView);
    expect(ops.addMotif(project, 'front', {})).toBe(project);
  });

  it('updateMotif / updateMotifs patch and normalise', () => {
    const project = withFour();
    const next = ops.updateMotifs(project, 'front', [A, B], {
      opacity: 0.5,
      colors: { primary: '#FFF' },
      blend: 'multiply',
    });
    expect(next.motifs.front[0]).toMatchObject({
      opacity: 0.5,
      colors: { primary: '#ffffff' },
      blend: 'multiply',
    });
    expect(next.motifs.front[1].opacity).toBe(0.5);
    expect(next.motifs.front[2]).toBe(project.motifs.front[2]);
    const renamed = ops.updateMotif(next, 'front', C, {
      name: 'Hero star',
      rotation: 190,
      clip: 'collar',
    });
    expect(renamed.motifs.front[2]).toMatchObject({
      name: 'Hero star',
      rotation: -170,
      clip: 'collar',
    });
    expect(ops.updateMotif(renamed, 'front', C, { clip: 'yoke' })).toBe(renamed);
    expect(ops.updateMotif(renamed, 'front', 'mtf_missing', { x: 1 })).toBe(renamed);
  });

  it('updateMotifsBatch commits transforms and skips locked', () => {
    let project = withFour();
    project = ops.setMotifsLocked(project, 'front', [B], true);
    const next = ops.updateMotifsBatch(project, 'front', [
      { id: A, x: 150, y: 520, rotation: 15 },
      { id: B, x: 999 },
      { id: 42 },
    ]);
    expect(next.motifs.front[0]).toMatchObject({ x: 150, y: 520, rotation: 15 });
    expect(next.motifs.front[1].x).toBe(200);
    expect(ops.updateMotifsBatch(next, 'front', 'nope')).toBe(next);
  });

  it('moveMotifsBy nudges unlocked instances only and clamps', () => {
    let project = ops.setMotifsLocked(withFour(), 'front', [B], true);
    project = ops.moveMotifsBy(project, 'front', [A, B], 10, -5);
    expect(project.motifs.front[0]).toMatchObject({ x: 110, y: 495 });
    expect(project.motifs.front[1]).toMatchObject({ x: 200, y: 500 });
    expect(ops.moveMotifsBy(project, 'front', [A], 0, 0)).toBe(project);
    expect(ops.moveMotifsBy(project, 'front', [A], NaN, NaN)).toBe(project);
    expect(ops.moveMotifsBy(project, 'front', [A], 1e9, 0).motifs.front[0].x).toBe(2400);
  });

  it('removeMotifs, flip, lock, visibility', () => {
    let project = withFour();
    expect(ops.removeMotifs(project, 'front', ['mtf_nothere'])).toBe(project);
    project = ops.removeMotifs(project, 'front', [B, C]);
    expect(order(project)).toEqual([A, D]);
    project = ops.flipMotifs(project, 'front', [A], 'x');
    expect(project.motifs.front[0].flipX).toBe(true);
    expect(ops.flipMotifs(project, 'front', [A], 'z')).toBe(project);
    project = ops.setMotifsLocked(project, 'front', [A], true);
    expect(ops.flipMotifs(project, 'front', [A], 'y')).toBe(project);
    project = ops.setMotifsVisible(project, 'front', [A, D], false);
    expect(project.motifs.front.every((m) => !m.visible)).toBe(true);
  });
});

describe('duplicate / copy / paste', () => {
  it('duplicates above the top-most original with offset and new ids', () => {
    const project = withFour();
    const next = ops.duplicateMotifs(project, 'front', [A, C], {
      newIds: ['mtf_copy0a', 'mtf_copy0c'],
    });
    expect(order(next)).toEqual([A, B, C, 'mtf_copy0a', 'mtf_copy0c', D]);
    expect(next.motifs.front[3]).toMatchObject({ x: 124, y: 524 });
    expect(ops.duplicateMotifs(project, 'front', ['mtf_nothere'])).toBe(project);
  });

  it('remaps group ids for copied groups and ignores taken ids', () => {
    let project = ops.groupMotifs(withFour(), 'front', [A, B], { groupId: 'grp_pair01' });
    project = ops.duplicateMotifs(project, 'front', [A, B], { newIds: [C, 'bad'] });
    const copies = project.motifs.front.slice(2, 4);
    expect(copies[0].id).not.toBe(C);
    expect(copies[0].groupId).toMatch(/^grp_/);
    expect(copies[0].groupId).not.toBe('grp_pair01');
    expect(copies[0].groupId).toBe(copies[1].groupId);
  });

  it('copyMotifs returns detached clones; pasteMotifs validates and offsets', () => {
    const project = withFour();
    const clip = ops.copyMotifs(project, 'front', [D, A]);
    expect(clip.map((m) => m.id)).toEqual([A, D]);
    clip[0].x = -1;
    expect(project.motifs.front[0].x).toBe(100);
    const pasted = ops.pasteMotifs(
      project,
      'back',
      [...clip, { source: { kind: 'motif', motifId: 'gone' } }],
      { offset: 0 },
    );
    expect(pasted.motifs.back).toHaveLength(2);
    expect(pasted.motifs.back[0].x).toBe(-1);
    expect(pasted.motifs.back[0].id).not.toBe(A);
    expect(ops.pasteMotifs(project, 'back', [])).toBe(project);
    expect(ops.copyMotifs(project, 'side', [A])).toEqual([]);
  });

  it('duplicate is a no-op when the cap would be exceeded', () => {
    let project = createProject({ garmentId: 'kurta' });
    for (let i = 0; i < CAPS.motifsPerView - 1; i += 1)
      project = ops.addMotif(project, 'front', {});
    const ids = project.motifs.front.slice(0, 2).map((m) => m.id);
    expect(ops.duplicateMotifs(project, 'front', ids)).toBe(project);
    expect(ops.pasteMotifs(project, 'front', ops.copyMotifs(project, 'front', ids))).toBe(project);
  });
});

describe('arrange', () => {
  it('reorders forward, backward, front, back', () => {
    const project = withFour();
    expect(order(ops.reorderMotifs(project, 'front', [A, B], 'forward'))).toEqual([C, A, B, D]);
    expect(order(ops.reorderMotifs(project, 'front', [C, D], 'backward'))).toEqual([A, C, D, B]);
    expect(order(ops.reorderMotifs(project, 'front', [B], 'front'))).toEqual([A, C, D, B]);
    expect(order(ops.reorderMotifs(project, 'front', [C], 'back'))).toEqual([C, A, B, D]);
    expect(ops.reorderMotifs(project, 'front', [D], 'forward')).toBe(project);
    expect(ops.reorderMotifs(project, 'front', [A], 'back')).toBe(project);
    expect(ops.reorderMotifs(project, 'front', [A], 'sideways')).toBe(project);
  });

  it('moveMotifToIndex', () => {
    const project = withFour();
    expect(order(ops.moveMotifToIndex(project, 'front', A, 3))).toEqual([B, C, D, A]);
    expect(ops.moveMotifToIndex(project, 'front', A, 0)).toBe(project);
  });

  it('groups contiguously at the top member and ungroups whole groups', () => {
    const project = withFour();
    const grouped = ops.groupMotifs(project, 'front', [A, C], { groupId: 'grp_abcdef' });
    expect(order(grouped)).toEqual([B, A, C, D]);
    expect(grouped.motifs.front.filter((m) => m.groupId === 'grp_abcdef')).toHaveLength(2);
    expect(ops.groupMotifs(grouped, 'front', [A, C], { groupId: 'grp_other1' })).toBe(grouped);
    expect(ops.groupMotifs(project, 'front', [A])).toBe(project);
    const ungrouped = ops.ungroupMotifs(grouped, 'front', [A]);
    expect(ungrouped.motifs.front.every((m) => m.groupId === null)).toBe(true);
    expect(ops.ungroupMotifs(project, 'front', [A])).toBe(project);
  });

  it('motifBounds accounts for rotation', () => {
    const box = motifBounds({ x: 0, y: 0, width: 100, height: 20, rotation: 90 });
    expect(box.maxX - box.minX).toBeCloseTo(20);
    expect(box.maxY - box.minY).toBeCloseTo(100);
  });

  it('aligns to the selection or explicit bounds, groups as units, locked stay', () => {
    let project = withFour();
    const left = ops.alignMotifs(project, 'front', [A, B, C], 'left');
    expect(left.motifs.front.slice(0, 3).map((m) => m.x)).toEqual([100, 100, 100]);
    const top = ops.alignMotifs(project, 'front', [A], 'top', {
      bounds: { x: 0, y: 0, width: 1200, height: 1500 },
    });
    expect(top.motifs.front[0].y).toBe(20);
    expect(ops.alignMotifs(project, 'front', [A], 'left')).toBe(project);
    expect(ops.alignMotifs(project, 'front', [A, B], 'diagonal')).toBe(project);
    project = ops.groupMotifs(project, 'front', [C, D], { groupId: 'grp_cdcdcd' });
    project = ops.setMotifsLocked(project, 'front', [B], true);
    const right = ops.alignMotifs(project, 'front', [A, B, C, D], 'right');
    const byId = Object.fromEntries(right.motifs.front.map((m) => [m.id, m.x]));
    expect(byId).toEqual({ [A]: 400, [B]: 200, [C]: 300, [D]: 400 });
  });

  it('distributes three or more units with equal gaps', () => {
    let project = withFour();
    project = ops.updateMotif(project, 'front', B, { x: 130 });
    const next = ops.distributeMotifs(project, 'front', [A, B, C, D], 'horizontal');
    const xs = next.motifs.front.map((m) => m.x);
    expect(xs[0]).toBe(100);
    expect(xs[3]).toBe(400);
    expect(xs[1]).toBeCloseTo(200);
    expect(xs[2]).toBeCloseTo(300);
    expect(ops.distributeMotifs(project, 'front', [A, B], 'horizontal')).toBe(project);
    expect(ops.distributeMotifs(project, 'front', [A, B, C], 'diagonal')).toBe(project);
    const aligned = withFour();
    expect(ops.distributeMotifs(aligned, 'front', [A, B, C, D], 'vertical')).toBe(aligned);
  });
});
