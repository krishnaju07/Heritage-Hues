import { describe, expect, it, vi } from 'vitest';
import { createStudioSession } from './studioSession.js';

function setup() {
  const queue = [];
  const handles = [];
  const startSaving = vi.fn(() => {
    const handle = { flush: vi.fn(async () => {}), stop: vi.fn(async () => {}) };
    handles.push(handle);
    return handle;
  });
  const session = createStudioSession({ startSaving, defer: (run) => queue.push(run) });
  const runDeferred = async () => {
    while (queue.length) queue.shift()();
    await Promise.resolve();
    await Promise.resolve();
  };
  return { session, startSaving, handles, runDeferred };
}

describe('createStudioSession: saving', () => {
  it('starts once and keeps running across an immediate release and re-acquire (StrictMode)', async () => {
    const { session, startSaving, handles, runDeferred } = setup();
    const releaseFirst = session.retainSaving();
    releaseFirst();
    const releaseSecond = session.retainSaving();
    await runDeferred();
    expect(startSaving).toHaveBeenCalledTimes(1);
    expect(handles[0].stop).not.toHaveBeenCalled();
    expect(session.isSaving()).toBe(true);

    releaseSecond();
    await runDeferred();
    expect(handles[0].stop).toHaveBeenCalledTimes(1);
    expect(session.isSaving()).toBe(false);
  });

  it('shares one instance between two pages and stops after the last one leaves', async () => {
    const { session, startSaving, handles, runDeferred } = setup();
    const leaving = session.retainSaving();
    const entering = session.retainSaving();
    leaving();
    leaving();
    await runDeferred();
    expect(startSaving).toHaveBeenCalledTimes(1);
    expect(handles[0].stop).not.toHaveBeenCalled();
    entering();
    await runDeferred();
    expect(handles[0].stop).toHaveBeenCalledTimes(1);
  });

  it('starts a fresh instance after a full stop', async () => {
    const { session, startSaving, runDeferred } = setup();
    session.retainSaving()();
    await runDeferred();
    session.retainSaving();
    expect(startSaving).toHaveBeenCalledTimes(2);
  });

  it('flushes the running instance, and resolves when none runs', async () => {
    const { session, handles } = setup();
    await expect(session.flush()).resolves.toBeUndefined();
    session.retainSaving();
    await session.flush();
    expect(handles[0].flush).toHaveBeenCalledTimes(1);
  });

  it('reports a failing final save instead of throwing', async () => {
    const onStopError = vi.fn();
    const failure = new Error('disk full');
    const session = createStudioSession({
      startSaving: () => ({ flush: async () => {}, stop: async () => Promise.reject(failure) }),
      defer: (run) => run(),
      onStopError,
    });
    session.retainSaving()();
    await vi.waitFor(() => expect(onStopError).toHaveBeenCalledWith(failure));
  });
});

describe('createStudioSession: ownership', () => {
  it('lets only the latest claim close its design', () => {
    const { session } = setup();
    const leaving = session.claim('prj_a');
    const entering = session.claim('prj_b');
    expect(session.release(leaving)).toBe(false);
    expect(session.release(entering)).toBe(true);
    expect(session.release(entering)).toBe(false);
  });

  it('hands ownership back to a remount (StrictMode)', () => {
    const { session } = setup();
    const first = session.claim('prj_a');
    expect(session.release(first)).toBe(true);
    const second = session.claim('prj_a');
    expect(session.release(second)).toBe(true);
  });
});
