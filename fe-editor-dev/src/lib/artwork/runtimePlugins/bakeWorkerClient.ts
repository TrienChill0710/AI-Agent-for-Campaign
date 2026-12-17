import type { JsonValue } from '@makeit-pod/core/artwork/plugin/runtime/json';
import type { RuntimePluginManifest } from '@makeit-pod/core/artwork/plugin/runtime/manifest';
import { DEFAULT_RUNTIME_PLUGIN_BUDGETS } from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import { RuntimePluginError } from '@makeit-pod/core/artwork/plugin/runtime/runtime';
import type { RuntimeBakeExecutor } from './bakeLayer';
import type { BakeWorkerReply, BakeWorkerRequest } from './bakeWorkerHost';

export interface BakeWorkerClientOptions {
  createWorker: () => Worker;
  /** The bundle `manifest` pins (sent to the worker the first time a version bakes there). */
  bundleOf: (manifest: RuntimePluginManifest) => Promise<string>;
  /**
   * How much longer than a call's own budget the worker may take to answer (its first call
   * also loads the bundle); past it the worker is replaced. The load budget plus a second.
   */
  slackMs?: number;
}

/** One bake asked for: what to send, and the caller's promise. */
interface BakeJob {
  manifest: RuntimePluginManifest;
  key: string;
  code: string;
  args: JsonValue[];
  timeMs: number;
  resolve: (result: JsonValue | null) => void;
  reject: (error: RuntimePluginError) => void;
}

const keyOf = (manifest: RuntimePluginManifest) =>
  `${manifest.id}@${manifest.version}#${manifest.bundle.sha256}`;

/**
 * Runs plugins' `bake` calls in one Web Worker, one at a time: the others wait in a queue
 * here, so a bake's time limit counts only its own run (its budget, plus `slackMs` for the
 * worker to load the bundle the first time). The worker is started on the first bake.
 * When it errors, or the running bake outlives its limit (QuickJS interrupts a call at its
 * budget, so a late answer means the worker itself is stuck), that bake fails, the worker
 * is replaced, and the queue goes on in the new one.
 */
export function createBakeWorkerClient(options: BakeWorkerClientOptions): RuntimeBakeExecutor {
  const slackMs = options.slackMs ?? DEFAULT_RUNTIME_PLUGIN_BUDGETS.loadMs + 1000;
  const queue: BakeJob[] = [];
  let worker: Worker | null = null;
  /** Bundles sent to the current worker. */
  let sent = new Set<string>();
  let running: { id: number; job: BakeJob; timer: ReturnType<typeof setTimeout> } | null = null;
  let nextId = 1;

  /** Ends the running bake, then starts the next. */
  function settle(outcome: { result: JsonValue | null } | { error: RuntimePluginError }): void {
    if (!running) return;
    clearTimeout(running.timer);
    const { job } = running;
    running = null;
    if ('error' in outcome) job.reject(outcome.error);
    else job.resolve(outcome.result);
    pump();
  }

  /** Fails the running bake with `error` and drops the worker; the queue starts a new one. */
  function replaceWorker(error: RuntimePluginError): void {
    worker?.terminate();
    worker = null;
    settle({ error });
  }

  function start(): Worker {
    const started = options.createWorker();
    sent = new Set();
    started.onmessage = (event: MessageEvent<BakeWorkerReply>) => {
      const reply = event.data;
      if (started !== worker || reply.id !== running?.id) return;
      if (reply.type === 'baked') settle({ result: reply.result });
      else settle({ error: new RuntimePluginError(reply.failure, reply.message) });
    };
    started.onerror = (event: ErrorEvent) => {
      if (started !== worker) return;
      replaceWorker(new RuntimePluginError('crashed', `the bake worker failed: ${event.message}`));
    };
    worker = started;
    return started;
  }

  /** The worker, started when there is none; null (job failed) when it cannot start. */
  function workerFor(job: BakeJob): Worker | null {
    if (worker) return worker;
    try {
      return start();
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      job.reject(new RuntimePluginError('crashed', `the bake worker could not start: ${reason}`));
      return null;
    }
  }

  function pump(): void {
    if (running) return;
    let job = queue.shift();
    let target = job ? workerFor(job) : null;
    // A worker that cannot start fails each waiting bake; a later bake tries again.
    while (job && !target) {
      job = queue.shift();
      target = job ? workerFor(job) : null;
    }
    if (!job || !target) return;
    if (!sent.has(job.key)) {
      const load: BakeWorkerRequest = {
        type: 'load',
        key: job.key,
        manifest: job.manifest,
        code: job.code,
      };
      target.postMessage(load);
      sent.add(job.key);
    }
    const id = nextId++;
    const timer = setTimeout(() => {
      if (running?.id === id) {
        replaceWorker(new RuntimePluginError('timeout', 'the bake worker stopped answering'));
      }
    }, job.timeMs + slackMs);
    running = { id, job, timer };
    const bake: BakeWorkerRequest = {
      type: 'bake',
      id,
      key: job.key,
      args: job.args,
      timeMs: job.timeMs,
    };
    target.postMessage(bake);
  }

  return {
    async bake(manifest, args, timeMs) {
      // Cached by sha256 after the first fetch; a new worker needs it again.
      const code = await options.bundleOf(manifest);
      return new Promise<JsonValue | null>((resolve, reject) => {
        queue.push({
          manifest,
          key: keyOf(manifest),
          code,
          args: [...args],
          timeMs,
          resolve,
          reject,
        });
        pump();
      });
    },
  };
}
