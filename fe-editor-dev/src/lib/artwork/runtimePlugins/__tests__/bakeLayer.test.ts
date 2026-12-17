import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import type { BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { bakeRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/bake';
import { createRuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import {
  DEFAULT_RUNTIME_PLUGIN_BUDGETS,
  DEFAULT_RUNTIME_PLUGIN_LIMITS,
} from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import { loadQuickJSRuntimePlugin } from '@makeit-pod/core/artwork/plugin/runtime/quickjs';
import {
  type LoadedRuntimePlugin,
  RuntimePluginError,
} from '@makeit-pod/core/artwork/plugin/runtime/runtime';
import releaseSync from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { bakeRuntimeLayer, type RuntimeBakeExecutor, setRuntimeBakeExecutor } from '../bakeLayer';
import { badgeFiles } from './samplePlugins';

const newModule = () => newQuickJSWASMModuleFromVariant(releaseSync);

/** No fonts: the label is not laid out, the rings are still drawn. */
const services: BakeServices = {
  fontEngine: { layoutText: () => Promise.reject(new Error('no fonts')) } as never,
  imageSize: () => null,
};

async function load(): Promise<LoadedRuntimePlugin> {
  const { manifest, code } = badgeFiles('1.1.0');
  return loadQuickJSRuntimePlugin(manifest, code, { newModule });
}

describe('bakeRuntimeLayer', () => {
  let main: LoadedRuntimePlugin;
  let worker: LoadedRuntimePlugin;

  beforeEach(async () => {
    [main, worker] = await Promise.all([load(), load()]);
  });

  afterEach(() => {
    setRuntimeBakeExecutor(null);
    main.runtime.dispose();
    worker.runtime.dispose();
  });

  function layer() {
    const kind = createRuntimeLayerKind(main);
    return { ...kind.createLayer({ x: 30, y: 40, zCoordinate: 1 }), rotation: 15 };
  }

  it("bakes through the executor: the same node as core's main-thread bake", async () => {
    const calls: (readonly unknown[])[] = [];
    const executor: RuntimeBakeExecutor = {
      bake: async (_manifest, args, timeMs) => {
        calls.push(args);
        return worker.runtime.call('bake', args, { timeMs }) ?? null;
      },
    };
    setRuntimeBakeExecutor(executor);
    const mainCall = vi.spyOn(main.runtime, 'call');

    const subject = layer();
    const node = await bakeRuntimeLayer(
      subject,
      createBakeContext(artworkLayerSet, services),
      main,
    );
    const expected = await bakeRuntimePluginLayer(
      subject,
      createBakeContext(artworkLayerSet, services),
      worker.runtime,
      DEFAULT_RUNTIME_PLUGIN_BUDGETS,
      DEFAULT_RUNTIME_PLUGIN_LIMITS,
    );

    expect(node).toEqual(expected);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.[0]).toEqual(subject.props);
    expect(calls[0]?.[1]).toEqual({ width: subject.width, height: subject.height });
    // Only `prepare` ran on the main thread's sandbox.
    expect(mainCall.mock.calls.map(([name]) => name)).not.toContain('bake');
  });

  it("rejects with the executor's failure", async () => {
    setRuntimeBakeExecutor({
      bake: () => Promise.reject(new RuntimePluginError('timeout', 'ran past its time budget')),
    });
    await expect(
      bakeRuntimeLayer(layer(), createBakeContext(artworkLayerSet, services), main),
    ).rejects.toMatchObject({ failure: 'timeout' });
  });

  it('records an omission once, on the real context', async () => {
    setRuntimeBakeExecutor({ bake: async () => ({ omit: 'too long' }) });
    const context = createBakeContext(artworkLayerSet, services);
    await expect(bakeRuntimeLayer(layer(), context, main)).resolves.toBeNull();
    expect(context.omitted).toEqual([
      expect.objectContaining({ reason: 'plugin:acme.badge: too long' }),
    ]);
  });

  it('bakes on the main thread without an executor', async () => {
    const mainCall = vi.spyOn(main.runtime, 'call');
    const node = await bakeRuntimeLayer(
      layer(),
      createBakeContext(artworkLayerSet, services),
      main,
    );
    expect(node).toMatchObject({ kind: 'group' });
    expect(mainCall.mock.calls.map(([name]) => name)).toContain('bake');
  });
});
