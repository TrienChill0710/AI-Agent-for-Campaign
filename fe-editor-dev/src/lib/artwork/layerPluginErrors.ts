import type { LayerPluginError } from '@makeit-pod/core/artwork/layers/types';
import { runtimePluginIdOf } from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import {
  RuntimePluginError,
  type RuntimePluginFailure,
} from '@makeit-pod/core/artwork/plugin/runtime/runtime';
import toast from '@/components/system/Toast/Toast';

/** What the user was doing when a plugin step failed. */
const STEP: Record<LayerPluginError['stage'], string> = {
  fromApi: 'open',
  toApi: 'save',
  load: 'draw',
  bake: 'draw',
  hook: 'update',
};

/** Why a runtime plugin's sandbox call failed, for the user. */
const FAILURE: Partial<Record<RuntimePluginFailure, string>> = {
  timeout: 'The plugin took too long.',
  memory: 'The plugin ran out of memory.',
  stack: 'The plugin ran out of memory.',
  crashed: 'The plugin stopped working.',
};

const reported = new Set<string>();

/**
 * The editor's `onPluginError`: logs every failure of a layer plugin, and tells the user
 * once per kind and step (a broken plugin fails for each of its layers, on every draw).
 * A runtime plugin is named by its id, with what went wrong in its sandbox (time, memory,
 * a crash). Core has already carried on without the layer, except a failed save, which throws.
 */
export function reportLayerPluginError(error: LayerPluginError): void {
  console.error(`[layer plugin ${error.kind}] ${error.stage} failed`, error.error);
  const key = `${error.kind}:${STEP[error.stage]}`;
  if (reported.has(key)) return;
  reported.add(key);
  const pluginId = runtimePluginIdOf(error.kind);
  const name = pluginId ?? error.kind;
  const cause =
    pluginId === undefined
      ? 'The layer type failed;'
      : error.error instanceof RuntimePluginError
        ? (FAILURE[error.error.failure] ?? 'The plugin failed.')
        : 'The plugin failed.';
  toast.danger(
    `Could not ${STEP[error.stage]} "${name}" layers.`,
    pluginId === undefined
      ? `${cause} other layers are not affected.`
      : `${cause} Other layers are not affected.`,
  );
}

export function resetLayerPluginErrorReports(): void {
  reported.clear();
}
