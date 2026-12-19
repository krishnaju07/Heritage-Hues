/*
 * Merge chains across gesture boundaries: a burst of separate arrow-key
 * presses (each press is its own beginGesture / apply / endGesture, as the
 * kit Slider does it) on one control within MERGE_WINDOW_MS is one undo step.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProject, updateRegion } from '@/model';
import { MERGE_WINDOW_MS } from './history.js';
import { useProjectStore } from './projectStore.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const store = () => useProjectStore.getState();
const opacity = () => store().project.regions.collar.opacity;

/** One key press on a slider: its own short gesture with one keyed change. */
function press(value, mergeKey = 'collar.opacity') {
  store().beginGesture();
  store().apply(updateRegion, 'collar', { opacity: value }, { mergeKey });
  store().endGesture();
}

beforeEach(() => {
  vi.useFakeTimers();
  store().close();
  store().replace(createProject({ garmentId: 'kurta' }));
});
afterEach(() => vi.useRealTimers());

describe('merge chain across gestures', () => {
  it('separate presses on one control inside the window are one undo step', () => {
    const original = store().project;
    press(0.8);
    vi.advanceTimersByTime(MERGE_WINDOW_MS - 1);
    press(0.7);
    vi.advanceTimersByTime(MERGE_WINDOW_MS);
    press(0.6);
    expect(store().past).toHaveLength(1);
    expect(opacity()).toBe(0.6);
    expect(store().undo()).toBe(true);
    expect(store().project).toBe(original);
    expect(store().redo()).toBe(true);
    expect(opacity()).toBe(0.6);
  });

  it('a pause longer than the window starts a new step', () => {
    press(0.8);
    vi.advanceTimersByTime(MERGE_WINDOW_MS + 1);
    press(0.7);
    expect(store().past).toHaveLength(2);
    store().undo();
    expect(opacity()).toBe(0.8);
  });

  it('presses on different controls stay separate steps', () => {
    press(0.8, 'collar.opacity');
    press(0.7, 'front-body.opacity');
    press(0.6, 'collar.opacity');
    expect(store().past).toHaveLength(3);
  });

  it('a keyed change outside a gesture continues the chain of a gesture, and back', () => {
    press(0.8);
    store().apply(updateRegion, 'collar', { opacity: 0.7 }, { mergeKey: 'collar.opacity' });
    press(0.6);
    expect(store().past).toHaveLength(1);
  });

  it('a gesture mixing keys, or an unkeyed change, ends the chain', () => {
    store().beginGesture();
    store().apply(updateRegion, 'collar', { opacity: 0.8 }, { mergeKey: 'collar.opacity' });
    store().apply(updateRegion, 'collar', { color: '#123456' }, { mergeKey: 'collar.color' });
    store().endGesture();
    press(0.7);
    expect(store().past).toHaveLength(2);

    store().apply(updateRegion, 'collar', { color: '#654321' });
    press(0.6);
    expect(store().past).toHaveLength(4);
  });

  it('undo cuts the chain: the next press is its own step', () => {
    press(0.8);
    press(0.7);
    store().undo();
    press(0.5);
    expect(store().past).toHaveLength(1);
    expect(store().canRedo()).toBe(false);
    store().undo();
    expect(opacity()).toBe(createProject({ garmentId: 'kurta' }).regions.collar.opacity);
  });

  it('a long drag is still one step of its own', () => {
    const original = store().project;
    store().beginGesture();
    for (let i = 1; i <= 5; i += 1) {
      store().apply(
        updateRegion,
        'collar',
        { opacity: 1 - i / 10 },
        { mergeKey: 'collar.opacity' },
      );
      vi.advanceTimersByTime(MERGE_WINDOW_MS * 2);
    }
    store().endGesture();
    expect(store().past).toEqual([original]);
  });
});
