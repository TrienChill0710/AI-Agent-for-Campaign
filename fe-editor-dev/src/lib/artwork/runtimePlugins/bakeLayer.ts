import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import type { BakeContext } from '@makeit-pod/core/artwork/bake/types';
import { bakeRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/bake';
import type { JsonValue } from '@makeit-pod/core/artwork/plugin/runtime/json';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import type { RuntimePluginManifest } from '@makeit-pod/core/artwork/plugin/runtime/manifest';
import {
  DEFAULT_RUNTIME_PLUGIN_BUDGETS,
  DEFAULT_RUNTIME_PLUGIN_LIMITS,
} from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import type {
  LoadedRuntimePlugin,
  PluginRuntime,
} from '@makeit-pod/core/artwork/plugin/runtime/runtime';
import type { RenderNode } from '@makeit-pod/core/renderSpec/schema/node';
import { createBakeWorkerClient } from './bakeWorkerClient';
import { loadedRuntimePluginBundle } from './source';

/** Runs a plugin's `bake` call somewhere other than the main thread's sandbox. */
export interface RuntimeBakeExecutor {
  bake(
    manifest: RuntimePluginManifest,
    args: readonly JsonValue[],
    timeMs: number,
  ): Promise<JsonValue | null>;
}

/** `undefined`: not chosen yet (the Web Worker when the browser has one). */
let executor: RuntimeBakeExecutor | null | undefined;

/** Sets where `bake` calls run; `null` keeps them on the main thread (tests). */
export function setRuntimeBakeExecutor(next: RuntimeBakeExecutor | null | undefined): void {
  executor = next;
}

function currentExecutor(): RuntimeBakeExecutor | null {
  if (executor === undefined) {
    executor =
      typeof Worker === 'undefined'
        ? null
        : createBakeWorkerClient({
            createWorker: () =>
              new Worker(new URL('./bake.worker.ts', import.meta.url), {
                type: 'module',
                name: 'runtime-plugin-bake',
              }),
            bundleOf: (manifest) => loadedRuntimePluginBundle(manifest),
          });
  }
  return executor;
}

/** Thrown by the capturing runtime to stop core's bake at the plugin's `bake` call. */
const DEFERRED = Symbol('bake deferred to the executor');

/** `runtime` with its `bake` call answered by `bake` and every other call passed through. */
function withBake(
  runtime: PluginRuntime,
  bake: (args: readonly JsonValue[], timeMs: number) => JsonValue | undefined,
): PluginRuntime {
  return {
    get usable() {
      return runtime.usable;
    },
    ready: () => runtime.ready(),
    dispose: () => {},
    call: (name, args, options) =>
      name === 'bake' ? bake(args, options.timeMs) : runtime.call(name, args, options),
  };
}

/**
 * Bakes a runtime plugin layer as core does (`bakeRuntimePluginLayer`, what the render server
 * runs), with the plugin's `bake` call in the executor (the Web Worker). Core's bake runs
 * twice: first on a scratch context until it calls `bake`, whose arguments the executor
 * then runs, then on the real context with that answer. `prepare` and the text layout run
 * twice (both cheap); the slow call runs once, off the main thread. Without an executor the
 * whole bake runs on the main thread's sandbox.
 */
export async function bakeRuntimeLayer(
  layer: ArtworkRuntimePluginLayer,
  context: BakeContext,
  plugin: LoadedRuntimePlugin,
): Promise<RenderNode | null> {
  const budgets = DEFAULT_RUNTIME_PLUGIN_BUDGETS;
  const limits = DEFAULT_RUNTIME_PLUGIN_LIMITS;
  const run = currentExecutor();
  if (!run) return bakeRuntimePluginLayer(layer, context, plugin.runtime, budgets, limits);

  let captured: { args: JsonValue[]; timeMs: number } | null = null;
  const capturing = withBake(plugin.runtime, (args, timeMs) => {
    captured = { args: [...args], timeMs };
    throw DEFERRED;
  });
  try {
    const scratch = createBakeContext(context.layers, context.services);
    const node = await bakeRuntimePluginLayer(layer, scratch, capturing, budgets, limits);
    // Core always calls `bake`; should it ever not, its answer stands.
    if (!captured) return bakeRuntimePluginLayer(layer, context, plugin.runtime, budgets, limits);
    return node;
  } catch (error) {
    if (error !== DEFERRED || !captured) throw error;
  }
  const { args, timeMs } = captured as { args: JsonValue[]; timeMs: number };
  const drawn = await run.bake(plugin.manifest, args, timeMs);
  return bakeRuntimePluginLayer(
    layer,
    context,
    withBake(plugin.runtime, () => drawn ?? undefined),
    budgets,
    limits,
  );
}
