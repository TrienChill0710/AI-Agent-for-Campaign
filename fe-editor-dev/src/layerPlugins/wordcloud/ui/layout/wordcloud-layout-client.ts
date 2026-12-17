import { layoutInputsHash } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-inputs-hash';
import {
  type LayoutInput,
  type LayoutResult,
  layoutWordcloud,
  ringsLookup,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-wordcloud';
import type { Pt } from '@makeit-pod/core/artwork/layers/wordcloud/engine/scanline-raster';
import type { WordcloudConfig } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import type { LoadedOutlines } from '@makeit-pod/core/artwork/layers/wordcloud/engine/word-outlines';
import { wordcloudTexts } from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud-texts';
import { WcLayoutMessage } from '../wordcloud-ui.enum';
import type { WcLayoutReply, WcLayoutRequest } from './wordcloud-layout-protocol';

/** Where layouts run: the worker in the browser, the main thread without one (tests, SSR). */
export interface WordcloudLayoutExecutor {
  layout(
    input: LayoutInput,
    outlines: WcLayoutRequest['outlines'],
    inputsHash: string,
  ): Promise<LayoutResult>;
}

/** Past this a worker is stuck (layouts are bounded and take well under a second). */
const WORKER_TIMEOUT_MS = 10_000;

const mainThreadExecutor: WordcloudLayoutExecutor = {
  layout: async (input, outlines, inputsHash) =>
    layoutWordcloud(input, ringsLookup(outlines), inputsHash),
};

interface Pending {
  resolve: (result: LayoutResult) => void;
  reject: (error: Error) => void;
}

/**
 * One lazily started worker; requests run in order inside it. A worker that errors or stops
 * answering is terminated and every waiting request fails; the next request starts a new one.
 * "Not answering" = no reply for `WORKER_TIMEOUT_MS` while requests wait (one watchdog, reset
 * on each reply): a long queue of healthy layouts never trips it.
 */
export function createWorkerLayoutExecutor(createWorker: () => Worker): WordcloudLayoutExecutor {
  let worker: Worker | null = null;
  const pending = new Map<number, Pending>();
  let nextId = 1;
  let watchdog: ReturnType<typeof setTimeout> | null = null;

  /** (Re)starts the watchdog while requests wait; stops it when none do. */
  const arm = () => {
    if (watchdog) clearTimeout(watchdog);
    watchdog = pending.size
      ? setTimeout(() => drop('the layout worker stopped answering'), WORKER_TIMEOUT_MS)
      : null;
  };

  const drop = (reason: string) => {
    worker?.terminate();
    worker = null;
    const jobs = [...pending.values()];
    pending.clear();
    arm();
    for (const job of jobs) job.reject(new Error(reason));
  };

  const start = () => {
    const started = createWorker();
    started.onmessage = (event: MessageEvent<WcLayoutReply>) => {
      const reply = event.data;
      const job = pending.get(reply.id);
      if (started !== worker || !job) return;
      pending.delete(reply.id);
      arm();
      if (reply.type === WcLayoutMessage.RESULT) job.resolve(reply.result);
      else job.reject(new Error(reply.message));
    };
    started.onerror = (event: ErrorEvent) => {
      if (started === worker) drop(`the layout worker failed: ${event.message}`);
    };
    worker = started;
    return started;
  };

  return {
    layout: (input, outlines, inputsHash) =>
      new Promise<LayoutResult>((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject });
        const request: WcLayoutRequest = {
          type: WcLayoutMessage.LAYOUT,
          id,
          input,
          inputsHash,
          outlines,
        };
        try {
          (worker ?? start()).postMessage(request);
          // Joining a busy queue keeps the running watchdog: a stuck worker still times out.
          if (!watchdog) arm();
        } catch (error) {
          // Could not start the worker or send to it: fail this request only.
          pending.delete(id);
          arm();
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      }),
  };
}

/** `undefined`: not chosen yet (the worker when the browser has one). */
let executor: WordcloudLayoutExecutor | null | undefined;

/** Sets where layouts run; `null` keeps them on the main thread (tests). */
export function setWordcloudLayoutExecutor(next: WordcloudLayoutExecutor | null | undefined): void {
  executor = next;
}

function currentExecutor(): WordcloudLayoutExecutor {
  if (executor === undefined) {
    executor =
      typeof Worker === 'undefined'
        ? null
        : createWorkerLayoutExecutor(
            () =>
              new Worker(new URL('./wordcloud-layout.worker.ts', import.meta.url), {
                type: 'module',
                name: 'wordcloud-layout',
              }),
          );
  }
  return executor ?? mainThreadExecutor;
}

/** A fresh layout of `config` from its seed, off the main thread when possible. */
export function computeWordcloudLayout(
  config: WordcloudConfig,
  outlines: LoadedOutlines,
): Promise<LayoutResult> {
  const texts = [...new Set(wordcloudTexts(config))];
  const packed = texts.map((text): [string, Pt[][] | null] => [
    text,
    outlines.get(text)?.rings ?? null,
  ]);
  const inputsHash = layoutInputsHash(config);
  const run = currentExecutor();
  if (run === mainThreadExecutor) return run.layout(config, packed, inputsHash);
  // A worker that cannot run (blocked, chunk missing) must not leave the cloud blank: the
  // same engine on the main thread gives the same layout.
  return run.layout(config, packed, inputsHash).catch((error) => {
    console.warn('Word Cloud layout worker failed, laying out on the main thread', error);
    return mainThreadExecutor.layout(config, packed, inputsHash);
  });
}
