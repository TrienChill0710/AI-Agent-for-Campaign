import type { RuntimePluginPin } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { runtimePluginPinsOf } from '@makeit-pod/core/artwork/plugin/runtime/versions';
import {
  loadEnabledRuntimePlugins,
  loadRuntimePluginPins,
  type RuntimePluginLoadOptions,
  runtimeLayerKind,
} from './registry';

/**
 * What must happen before an artwork is read (`responseToPages`): reading a layer is
 * synchronous, so every runtime plugin version it pins has to be loaded first.
 */

let enabledLoad: Promise<void> | null = null;

/** Loads the shop's plugins (`GET /plugins`) once per session. Never rejects. */
export function ensureEnabledRuntimePlugins(options?: RuntimePluginLoadOptions): Promise<void> {
  enabledLoad ??= loadEnabledRuntimePlugins(options).catch(() => {});
  return enabledLoad;
}

/**
 * Loads the enabled plugins, then every plugin version `values` pin (artwork responses,
 * layouts, layers, editor documents such as a draft). Resolves once they are in the layer
 * set; a version that fails is reported and its layers load as unknown kinds. Never rejects.
 */
export async function prepareRuntimePluginsFor(
  values: readonly unknown[],
  options?: RuntimePluginLoadOptions,
): Promise<void> {
  await ensureEnabledRuntimePlugins(options);
  const pins = pinsOf(values);
  if (pins.length === 0) return;
  await loadRuntimePluginPins(pins, options).catch(() => {});
}

/** Every plugin version `values` pin, once each. */
function pinsOf(values: readonly unknown[]): RuntimePluginPin[] {
  const pins = new Map<string, RuntimePluginPin>();
  for (const value of values) {
    if (value === null || value === undefined) continue;
    for (const pin of runtimePluginPinsOf(value)) {
      pins.set(`${pin.id}@${pin.version}#${pin.sha256}`, pin);
    }
  }
  return [...pins.values()];
}

/** `true` when every plugin version `values` pin is loaded already (none pinned included). */
export function runtimePluginPinsLoaded(values: readonly unknown[]): boolean {
  return pinsOf(values).every((pin) => runtimeLayerKind(pin.id)?.hasVersion(pin) === true);
}

/** Forgets that the enabled plugins were loaded (tests). */
export function resetRuntimePluginPreparation(): void {
  enabledLoad = null;
}
