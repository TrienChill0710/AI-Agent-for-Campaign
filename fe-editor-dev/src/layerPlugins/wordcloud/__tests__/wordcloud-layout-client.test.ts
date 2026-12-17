import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_WORDCLOUD_CONFIG } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import { layoutInputsHash } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-inputs-hash';
import { layoutWordcloud } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-wordcloud';
import type { LoadedOutlines } from '@makeit-pod/core/artwork/layers/wordcloud/engine/word-outlines';
import {
  computeWordcloudLayout,
  createWorkerLayoutExecutor,
  setWordcloudLayoutExecutor,
} from '../ui/layout/wordcloud-layout-client';
import type { WcLayoutRequest } from '../ui/layout/wordcloud-layout-protocol';
import { WcLayoutMessage } from '../ui/wordcloud-ui.enum';
import { boxOutlines, input } from './engine-fixtures';

/** A Worker stand-in: records requests, replies on demand. */
class FakeWorker {
  static created: FakeWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  requests: WcLayoutRequest[] = [];
  terminated = false;
  constructor() {
    FakeWorker.created.push(this);
  }
  postMessage(request: WcLayoutRequest) {
    this.requests.push(request);
  }
  terminate() {
    this.terminated = true;
  }
  reply(data: unknown) {
    this.onmessage?.({ data } as MessageEvent);
  }
}

const result = { layout: { inputsHash: 'h', board: 500, placements: [] }, skippedMain: false };

function executor() {
  FakeWorker.created = [];
  return createWorkerLayoutExecutor(() => new FakeWorker() as unknown as Worker);
}

afterEach(() => {
  vi.useRealTimers();
  setWordcloudLayoutExecutor(undefined);
});

describe('createWorkerLayoutExecutor', () => {
  it('starts one worker lazily and resolves each request by its id', async () => {
    const run = executor();
    expect(FakeWorker.created).toHaveLength(0);
    const a = run.layout(input(), [], 'a');
    const b = run.layout(input(), [], 'b');
    const [worker] = FakeWorker.created;
    expect(FakeWorker.created).toHaveLength(1);
    expect(worker.requests.map((r) => r.type)).toEqual([
      WcLayoutMessage.LAYOUT,
      WcLayoutMessage.LAYOUT,
    ]);
    worker.reply({ type: WcLayoutMessage.RESULT, id: worker.requests[1].id, result });
    worker.reply({ type: WcLayoutMessage.ERROR, id: worker.requests[0].id, message: 'bad input' });
    await expect(b).resolves.toEqual(result);
    await expect(a).rejects.toThrow('bad input');
  });

  it('fails every waiting request when the worker errors, then starts a new one', async () => {
    const run = executor();
    const pending = run.layout(input(), [], 'a');
    const [first] = FakeWorker.created;
    first.onerror?.({ message: 'boom' } as ErrorEvent);
    await expect(pending).rejects.toThrow('boom');
    expect(first.terminated).toBe(true);
    void run.layout(input(), [], 'b');
    expect(FakeWorker.created).toHaveLength(2);
  });

  it('terminates a worker that stops answering', async () => {
    vi.useFakeTimers();
    const run = executor();
    const pending = run.layout(input(), [], 'a');
    const assertion = expect(pending).rejects.toThrow('stopped answering');
    vi.advanceTimersByTime(10_000);
    await assertion;
    expect(FakeWorker.created[0].terminated).toBe(true);
  });

  it('a long queue of healthy layouts never trips the timeout', async () => {
    vi.useFakeTimers();
    const run = executor();
    const a = run.layout(input(), [], 'a');
    const b = run.layout(input(), [], 'b');
    const [worker] = FakeWorker.created;
    vi.advanceTimersByTime(9_000);
    worker.reply({ type: WcLayoutMessage.RESULT, id: worker.requests[0].id, result });
    vi.advanceTimersByTime(9_000);
    worker.reply({ type: WcLayoutMessage.RESULT, id: worker.requests[1].id, result });
    await expect(a).resolves.toEqual(result);
    await expect(b).resolves.toEqual(result);
    expect(worker.terminated).toBe(false);
  });

  it('fails only this request when the worker cannot be started', async () => {
    const run = createWorkerLayoutExecutor(() => {
      throw new Error('blocked by CSP');
    });
    await expect(run.layout(input(), [], 'a')).rejects.toThrow('blocked by CSP');
  });

  it('ignores a late reply from a dropped worker', async () => {
    const run = executor();
    const pending = run.layout(input(), [], 'a');
    const [first] = FakeWorker.created;
    first.onerror?.({ message: 'boom' } as ErrorEvent);
    await expect(pending).rejects.toThrow();
    expect(() => first.reply({ type: WcLayoutMessage.RESULT, id: 1, result })).not.toThrow();
  });
});

describe('computeWordcloudLayout', () => {
  const outlines: LoadedOutlines = {
    get: (text) => ({ glyphs: [], rings: [...(boxOutlines(text) ?? [])] }),
    degraded: false,
  };

  it('on the main thread equals the engine run directly, hashed from the config', async () => {
    setWordcloudLayoutExecutor(null);
    const config = { ...DEFAULT_WORDCLOUD_CONFIG, seed: 5 };
    const hash = layoutInputsHash(config);
    const got = await computeWordcloudLayout(config, outlines);
    expect(got).toEqual(layoutWordcloud(config, boxOutlines, hash));
    expect(got.layout.inputsHash).toBe(hash);
  });

  it('sends each distinct word once, a word without outline as null', async () => {
    const sent: WcLayoutRequest['outlines'][] = [];
    setWordcloudLayoutExecutor({
      layout: async (_input, packed) => {
        sent.push(packed);
        return result;
      },
    });
    const config = { ...DEFAULT_WORDCLOUD_CONFIG, mainWords: ['Love'], words: ['Love', 'Home'] };
    const partial: LoadedOutlines = {
      get: (text) => (text === 'Home' ? null : outlines.get(text)),
      degraded: true,
    };
    await computeWordcloudLayout(config, partial);
    expect(sent[0].map(([text]) => text)).toEqual(['Love', 'Home']);
    expect(sent[0][1][1]).toBeNull();
  });

  it('falls back to the main thread when the worker fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setWordcloudLayoutExecutor({
      layout: async () => {
        throw new Error('worker blocked');
      },
    });
    const config = { ...DEFAULT_WORDCLOUD_CONFIG, seed: 5 };
    const got = await computeWordcloudLayout(config, outlines);
    expect(got).toEqual(layoutWordcloud(config, boxOutlines, layoutInputsHash(config)));
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
