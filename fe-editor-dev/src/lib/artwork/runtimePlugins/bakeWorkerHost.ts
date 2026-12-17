import type { QuickJSWASMModule } from 'quickjs-emscripten-core';
import type { JsonValue } from '@makeit-pod/core/artwork/plugin/runtime/json';
import type { RuntimePluginManifest } from '@makeit-pod/core/artwork/plugin/runtime/manifest';
import { loadQuickJSRuntimePlugin } from '@makeit-pod/core/artwork/plugin/runtime/quickjs';
import {
  type LoadedRuntimePlugin,
  RuntimePluginError,
  type RuntimePluginFailure,
} from '@makeit-pod/core/artwork/plugin/runtime/runtime';
import { newQuickJSModule } from './quickjsModule';

/**
 * The bake worker's side (`bake.worker.ts`): its own QuickJS sandbox for each bundle the
 * editor sends, running only the plugin's `bake` call. The editor's main thread keeps
 * `prepare`, text layout and images (see `bakeLayer.ts`); both sandboxes run the same bundle,
 * so they compute the same numbers.
 */

/** Editor → worker. `key` names a loaded version (id, version, sha256). */
export type BakeWorkerRequest =
  | { type: 'load'; key: string; manifest: RuntimePluginManifest; code: string }
  | { type: 'bake'; id: number; key: string; args: JsonValue[]; timeMs: number };

/** Worker → editor, one per `bake` request. */
export type BakeWorkerReply =
  | { type: 'baked'; id: number; result: JsonValue | null }
  | { type: 'failed'; id: number; failure: RuntimePluginFailure; message: string };

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function createBakeWorkerHost(
  post: (reply: BakeWorkerReply) => void,
  newModule: () => Promise<QuickJSWASMModule> = newQuickJSModule,
) {
  const plugins = new Map<string, Promise<LoadedRuntimePlugin>>();

  const fail = (id: number, failure: RuntimePluginFailure, error: unknown) =>
    post({ type: 'failed', id, failure, message: messageOf(error) });

  return {
    async handle(request: BakeWorkerRequest): Promise<void> {
      if (request.type === 'load') {
        if (plugins.has(request.key)) return;
        // Checks the bundle against the manifest's sha256 before loading it.
        const loading = loadQuickJSRuntimePlugin(request.manifest, request.code, { newModule });
        plugins.set(request.key, loading);
        await loading.catch(() => undefined);
        return;
      }
      const loading = plugins.get(request.key);
      if (!loading) {
        fail(request.id, 'missing', new Error(`bundle ${request.key} was not sent to the worker`));
        return;
      }
      let plugin: LoadedRuntimePlugin;
      try {
        plugin = await loading;
      } catch (error) {
        fail(request.id, 'crashed', error);
        return;
      }
      try {
        // A sandbox broken by an earlier call is rebuilt first.
        if (!(await plugin.runtime.ready())) {
          throw new RuntimePluginError('crashed', 'the sandbox could not be rebuilt');
        }
        const result = plugin.runtime.call('bake', request.args, { timeMs: request.timeMs });
        post({ type: 'baked', id: request.id, result: result ?? null });
      } catch (error) {
        fail(request.id, error instanceof RuntimePluginError ? error.failure : 'threw', error);
      }
    },

    dispose(): void {
      for (const loading of plugins.values()) {
        void loading.then((plugin) => plugin.runtime.dispose()).catch(() => undefined);
      }
      plugins.clear();
    },
  };
}
