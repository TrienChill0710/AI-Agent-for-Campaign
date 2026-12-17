import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RuntimePluginError } from '@makeit-pod/core/artwork/plugin/runtime/runtime';
import type { BakeWorkerReply, BakeWorkerRequest } from '../bakeWorkerHost';
import { createBakeWorkerClient } from '../bakeWorkerClient';
import { badgeFiles } from './samplePlugins';

/** A Worker that records what it is sent and replies when the test says. */
class FakeWorker {
  static created: FakeWorker[] = [];
  sent: BakeWorkerRequest[] = [];
  terminated = false;
  onmessage: ((event: MessageEvent<BakeWorkerReply>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  constructor() {
    FakeWorker.created.push(this);
  }
  postMessage(message: BakeWorkerRequest) {
    this.sent.push(message);
  }
  terminate() {
    this.terminated = true;
  }
  reply(message: BakeWorkerReply) {
    this.onmessage?.({ data: message } as MessageEvent<BakeWorkerReply>);
  }
  lastBake() {
    return this.sent.filter((m) => m.type === 'bake').at(-1) as Extract<
      BakeWorkerRequest,
      { type: 'bake' }
    >;
  }
}

const { manifest, code } = badgeFiles('1.1.0');

describe('bake worker client', () => {
  beforeEach(() => {
    FakeWorker.created = [];
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  function client() {
    return createBakeWorkerClient({
      createWorker: () => new FakeWorker() as unknown as Worker,
      bundleOf: async () => code,
      slackMs: 1000,
    });
  }

  it('sends a bundle once, then each bake, and resolves with the reply', async () => {
    const executor = client();
    const first = executor.bake(manifest, [1], 3000);
    await vi.waitFor(() => expect(FakeWorker.created[0]?.lastBake()).toBeDefined());
    const worker = FakeWorker.created[0] as FakeWorker;
    worker.reply({ type: 'baked', id: worker.lastBake().id, result: { kind: 'group' } });
    await expect(first).resolves.toEqual({ kind: 'group' });

    const second = executor.bake(manifest, [2], 3000);
    await vi.waitFor(() => expect(worker.sent.filter((m) => m.type === 'bake')).toHaveLength(2));
    worker.reply({ type: 'baked', id: worker.lastBake().id, result: null });
    await expect(second).resolves.toBeNull();

    expect(worker.sent.filter((m) => m.type === 'load')).toHaveLength(1);
    expect(worker.lastBake()).toMatchObject({ args: [2], timeMs: 3000 });
  });

  it('rejects with the RuntimePluginError the worker reports', async () => {
    const executor = client();
    const baking = executor.bake(manifest, [], 3000);
    await vi.waitFor(() => expect(FakeWorker.created[0]?.lastBake()).toBeDefined());
    const worker = FakeWorker.created[0] as FakeWorker;
    worker.reply({
      type: 'failed',
      id: worker.lastBake().id,
      failure: 'memory',
      message: 'out of memory',
    });
    const error = await baking.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RuntimePluginError);
    expect(error).toMatchObject({ failure: 'memory', message: 'out of memory' });
  });

  it('gives up on a worker that does not answer in time and starts a new one', async () => {
    const executor = client();
    const baking = executor.bake(manifest, [], 3000);
    const failed = baking.catch((e: unknown) => e);
    await vi.waitFor(() => expect(FakeWorker.created[0]?.lastBake()).toBeDefined());
    await vi.advanceTimersByTimeAsync(4001);
    expect(await failed).toMatchObject({ failure: 'timeout' });
    expect(FakeWorker.created[0]?.terminated).toBe(true);

    const next = executor.bake(manifest, [], 3000);
    await vi.waitFor(() => expect(FakeWorker.created[1]?.lastBake()).toBeDefined());
    const worker = FakeWorker.created[1] as FakeWorker;
    // The new worker gets the bundle again.
    expect(worker.sent[0]).toMatchObject({ type: 'load' });
    worker.reply({ type: 'baked', id: worker.lastBake().id, result: 1 });
    await expect(next).resolves.toBe(1);
  });

  it('fails the running bake as crashed when the worker errors, and moves the rest on', async () => {
    const executor = client();
    const running = executor.bake(manifest, ['a'], 3000).catch((e: unknown) => e);
    const queued = executor.bake(manifest, ['b'], 3000);
    await vi.waitFor(() => expect(FakeWorker.created[0]?.lastBake()).toBeDefined());
    FakeWorker.created[0]?.onerror?.({ message: 'boom' } as ErrorEvent);
    expect(await running).toMatchObject({ failure: 'crashed' });
    expect(FakeWorker.created[0]?.terminated).toBe(true);

    await vi.waitFor(() => expect(FakeWorker.created[1]?.lastBake()).toBeDefined());
    const next = FakeWorker.created[1] as FakeWorker;
    expect(next.lastBake()).toMatchObject({ args: ['b'] });
    next.reply({ type: 'baked', id: next.lastBake().id, result: 'b' });
    await expect(queued).resolves.toBe('b');
  });

  it('runs one bake at a time: the next is sent when the previous answers', async () => {
    const executor = client();
    const first = executor.bake(manifest, ['a'], 3000);
    const second = executor.bake(manifest, ['b'], 3000);
    await vi.waitFor(() => expect(FakeWorker.created[0]?.lastBake()).toBeDefined());
    const worker = FakeWorker.created[0] as FakeWorker;
    expect(worker.sent.filter((m) => m.type === 'bake')).toHaveLength(1);

    worker.reply({ type: 'baked', id: worker.lastBake().id, result: 'a' });
    await expect(first).resolves.toBe('a');
    await vi.waitFor(() => expect(worker.lastBake()).toMatchObject({ args: ['b'] }));
    worker.reply({ type: 'baked', id: worker.lastBake().id, result: 'b' });
    await expect(second).resolves.toBe('b');
  });

  it('does not count the time a bake waits behind others', async () => {
    const executor = client();
    const first = executor.bake(manifest, ['a'], 3000);
    const second = executor.bake(manifest, ['b'], 3000);
    await vi.waitFor(() => expect(FakeWorker.created[0]?.lastBake()).toBeDefined());
    const worker = FakeWorker.created[0] as FakeWorker;

    await vi.advanceTimersByTimeAsync(3500);
    worker.reply({ type: 'baked', id: worker.lastBake().id, result: 'a' });
    await expect(first).resolves.toBe('a');
    await vi.waitFor(() => expect(worker.lastBake()).toMatchObject({ args: ['b'] }));

    // 7 s since it was asked for, 3.5 s since it started: within its 4 s.
    await vi.advanceTimersByTimeAsync(3500);
    worker.reply({ type: 'baked', id: worker.lastBake().id, result: 'b' });
    await expect(second).resolves.toBe('b');
    expect(worker.terminated).toBe(false);
  });

  it('fails only the bake that timed out; the queued one runs on a new worker', async () => {
    const executor = client();
    const slow = executor.bake(manifest, ['slow'], 3000).catch((e: unknown) => e);
    const queued = executor.bake(manifest, ['next'], 3000);
    await vi.waitFor(() => expect(FakeWorker.created[0]?.lastBake()).toBeDefined());

    await vi.advanceTimersByTimeAsync(4001);
    expect(await slow).toMatchObject({ failure: 'timeout' });
    await vi.waitFor(() => expect(FakeWorker.created[1]?.lastBake()).toBeDefined());
    const worker = FakeWorker.created[1] as FakeWorker;
    expect(worker.sent[0]).toMatchObject({ type: 'load' });
    worker.reply({ type: 'baked', id: worker.lastBake().id, result: 'next' });
    await expect(queued).resolves.toBe('next');
  });
});

describe('bake worker client when no worker can start', () => {
  it('fails each bake instead of leaving it waiting, and starts again later', async () => {
    let fails = true;
    const created: FakeWorker[] = [];
    const executor = createBakeWorkerClient({
      createWorker: () => {
        if (fails) throw new Error('blocked by CSP');
        const worker = new FakeWorker();
        created.push(worker);
        return worker as unknown as Worker;
      },
      bundleOf: async () => code,
      slackMs: 1000,
    });

    const first = executor.bake(manifest, ['a'], 3000).catch((e: unknown) => e);
    const second = executor.bake(manifest, ['b'], 3000).catch((e: unknown) => e);
    expect(await first).toMatchObject({ failure: 'crashed' });
    expect(await second).toMatchObject({ failure: 'crashed' });

    fails = false;
    const third = executor.bake(manifest, ['c'], 3000);
    await vi.waitFor(() => expect(created[0]?.lastBake()).toBeDefined());
    created[0]?.reply({ type: 'baked', id: created[0].lastBake().id, result: 'c' });
    await expect(third).resolves.toBe('c');
  });
});
