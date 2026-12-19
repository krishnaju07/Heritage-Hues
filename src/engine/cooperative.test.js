import { describe, expect, it, vi } from 'vitest';
import { createScheduler, drainSteps, nextTask, runSteps, runStepsCooperatively, throwIfAborted } from './cooperative.js';

function* counter(log, units = 3, ticks = 2) {
  for (let u = 1; u <= units; u += 1) {
    for (let t = 0; t < ticks; t += 1) {
      log.push(`work ${u}.${t}`);
      yield null;
    }
    yield `unit ${u}`;
  }
  return 'done';
}

describe('runSteps', () => {
  it('drains a generator synchronously and returns its result', () => {
    const log = [];
    expect(runSteps(counter(log))).toBe('done');
    expect(log).toHaveLength(6);
  });
});

describe('createScheduler / runStepsCooperatively', () => {
  it('runs the same work, reports each unit once in order and returns the same result', async () => {
    const units = [];
    const log = [];
    const scheduler = createScheduler({ onStep: (label) => units.push(label), yieldTask: async () => {} });
    await expect(runStepsCooperatively(counter(log), scheduler)).resolves.toBe('done');
    expect(units).toEqual(['unit 1', 'unit 2', 'unit 3']);
    const syncLog = [];
    runSteps(counter(syncLog));
    expect(log).toEqual(syncLog);
  });

  it('yields to the browser only once the work budget is spent', async () => {
    let now = 0;
    const yieldTask = vi.fn(async () => {});
    const scheduler = createScheduler({ budgetMs: 40, now: () => now, yieldTask });
    await scheduler.checkpoint(null);
    now = 39;
    await scheduler.checkpoint('a');
    expect(yieldTask).not.toHaveBeenCalled();
    now = 41;
    await scheduler.checkpoint(null);
    expect(yieldTask).toHaveBeenCalledTimes(1);
    now = 60; // 19 ms after the last yield
    await scheduler.checkpoint(null);
    expect(yieldTask).toHaveBeenCalledTimes(1);
  });

  it('rejects with export/aborted at the first safe point after the signal fires, and closes the generator', async () => {
    const controller = new AbortController();
    const log = [];
    const steps = counter(log, 5, 1);
    const scheduler = createScheduler({
      signal: controller.signal,
      yieldTask: async () => {},
      onStep: (label) => {
        if (label === 'unit 2') controller.abort();
      },
    });
    await expect(runStepsCooperatively(steps, scheduler)).rejects.toMatchObject({ code: 'export/aborted' });
    expect(log).toEqual(['work 1.0', 'work 2.0']);
    expect(steps.next().done).toBe(true);
  });

  it('notices an abort that lands while yielded', async () => {
    const controller = new AbortController();
    let now = 0;
    const scheduler = createScheduler({
      signal: controller.signal,
      budgetMs: 1,
      now: () => (now += 5),
      yieldTask: async () => controller.abort(),
    });
    await expect(scheduler.checkpoint(null)).rejects.toMatchObject({ code: 'export/aborted' });
  });

  it('drainSteps picks the driver', async () => {
    expect(drainSteps(counter([]), null)).toBe('done');
    await expect(drainSteps(counter([]), createScheduler({ yieldTask: async () => {} }))).resolves.toBe('done');
  });
});

describe('nextTask / throwIfAborted', () => {
  it('resolves on a later macrotask', async () => {
    const order = [];
    const task = nextTask().then(() => order.push('task'));
    await Promise.resolve();
    order.push('microtask');
    await task;
    expect(order).toEqual(['microtask', 'task']);
  });

  it('throws an AppError only once the signal has fired', () => {
    const controller = new AbortController();
    expect(() => throwIfAborted(controller.signal)).not.toThrow();
    expect(() => throwIfAborted(undefined)).not.toThrow();
    controller.abort();
    expect(() => throwIfAborted(controller.signal)).toThrow(expect.objectContaining({ code: 'export/aborted' }));
  });
});
