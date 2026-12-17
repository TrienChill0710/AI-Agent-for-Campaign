import type { QuickJSWASMModule } from 'quickjs-emscripten-core';
import {
  createRuntimeLayerKind,
  type RuntimeLayerKind,
} from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import type { RuntimePluginPin } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import {
  compareVersions,
  type RuntimePluginManifest,
} from '@makeit-pod/core/artwork/plugin/runtime/manifest';
import { runtimeKindOf } from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import { loadQuickJSRuntimePlugin } from '@makeit-pod/core/artwork/plugin/runtime/quickjs';
import type { LoadedRuntimePlugin } from '@makeit-pod/core/artwork/plugin/runtime/runtime';
import { artworkLayerSet, installRuntimeLayerKinds } from '@/lib/artwork/layerSet';
import { bakeRuntimeLayer } from './bakeLayer';
import { newQuickJSModule } from './quickjsModule';
import {
  fetchRuntimePluginBundle,
  type RuntimePluginRef,
  type RuntimePluginRelease,
  type RuntimePluginSourceOptions,
  releaseOf,
  runtimePluginApi,
  withTimeout,
} from './source';

/**
 * The runtime layer plugins of this editor session (core's `docs/layer-plugin-runtime-spec.md`
 * §6): each loaded version in a QuickJS sandbox of its own, one bridge kind per plugin, and
 * those kinds installed in `artworkLayerSet`.
 *
 * - The shop's plugins (`loadEnabledRuntimePlugins`, `GET /plugins`) are offered in the
 *   Element menu; new layers and edited layers use their newest version.
 * - Every version an artwork pins (`loadRuntimePluginPins`, `POST /plugins/resolve`) is
 *   loaded before the artwork, because loading a layer is synchronous. A plugin that is not enabled still gets a kind
 *   from its pins (newest pinned version current), so its layers open, draw and save as the
 *   render server prints them; it is just not offered for new layers.
 * - A version the shop does not have, that cannot be fetched, or whose bundle is not the
 *   pinned sha256 is left out (reported when it fails to load): its layers load as unknown
 *   kinds, kept as they are on save.
 */

export interface RuntimePluginLoadOptions extends RuntimePluginSourceOptions {
  /** A fresh QuickJS module (one per sandbox); the release-sync variant when absent. */
  newModule?: () => Promise<QuickJSWASMModule>;
}

const pinKey = (pin: RuntimePluginPin) => `${pin.id}@${pin.version}#${pin.sha256}`;
const pinOf = (manifest: RuntimePluginManifest): RuntimePluginPin => ({
  id: manifest.id,
  version: manifest.version,
  sha256: manifest.bundle.sha256,
});

/** Loaded versions by pin, and the loads still running (each version is loaded once). */
const loaded = new Map<string, LoadedRuntimePlugin>();
/** The toolbar icon of each loaded version, by pin. */
const icons = new Map<string, string | null>();
const loading = new Map<string, Promise<LoadedRuntimePlugin | null>>();
/** The bridge kind of each plugin, by plugin id. */
const kinds = new Map<string, RuntimeLayerKind>();
/** The enabled plugins, by id, at their enabled version. */
let enabled: RuntimePluginRef[] = [];
/** Kinds made since the last install into the layer set. */
let installed: readonly RuntimeLayerKind[] = [];

function report(id: string, error: unknown): void {
  artworkLayerSet.reportError({ kind: runtimeKindOf(id), stage: 'load', error });
}

/**
 * Loads one published version into a sandbox: fetches its bundle and checks its hash.
 * `null` (reported) on failure.
 */
function loadVersion(
  release: RuntimePluginRelease,
  options: RuntimePluginLoadOptions,
): Promise<LoadedRuntimePlugin | null> {
  const key = pinKey(pinOf(release.manifest));
  const known = loaded.get(key);
  if (known) return Promise.resolve(known);
  const running = loading.get(key);
  if (running) return running;
  const task = (async () => {
    try {
      const code = await fetchRuntimePluginBundle(release, options);
      const plugin = await loadQuickJSRuntimePlugin(release.manifest, code, {
        newModule: options.newModule ?? newQuickJSModule,
      });
      loaded.set(key, plugin);
      icons.set(key, release.iconUrl);
      return plugin;
    } catch (error) {
      report(release.manifest.id, error);
      loading.delete(key);
      return null;
    }
  })();
  loading.set(key, task);
  return task;
}

/** The releases of registry entries; an entry whose manifest does not check is reported. */
function releasesOf(entries: Parameters<typeof releaseOf>[0][]): RuntimePluginRelease[] {
  return entries.flatMap((entry) => {
    try {
      return [releaseOf(entry)];
    } catch (error) {
      report(entry.pluginId, error);
      return [];
    }
  });
}

/**
 * `kind` baking as the editor does: the plugin's `bake` call in the Web Worker, the rest of
 * core's bake on the main thread (`bakeRuntimeLayer`), with the version the layer pins.
 */
function withEditorBake(kind: RuntimeLayerKind): RuntimeLayerKind {
  kind.load = () => ({
    bake: (layer, context) => {
      const plugin = loaded.get(pinKey(layer.plugin));
      if (!plugin) {
        throw new Error(`${layer.plugin.id}@${layer.plugin.version} is not loaded`);
      }
      return bakeRuntimeLayer(layer, context, plugin);
    },
  });
  return kind;
}

/** A kind made from `current`, holding every other loaded version of the same plugin. */
function kindFrom(current: LoadedRuntimePlugin): RuntimeLayerKind {
  const kind = withEditorBake(createRuntimeLayerKind(current));
  for (const other of loaded.values()) {
    if (other.manifest.id !== current.manifest.id || other === current) continue;
    try {
      kind.addVersion(other);
    } catch (error) {
      report(current.manifest.id, error);
    }
  }
  return kind;
}

/**
 * Adds `version` to the plugin's kind, making the kind from it when there is none. A plugin
 * not at its enabled version (not enabled, or its enabled version failed to load) follows
 * its newest pinned version: a newer one arriving later (another artwork) makes a new kind
 * with it as current, so its layers can be edited.
 */
function addToKind(version: LoadedRuntimePlugin): void {
  const { id } = version.manifest;
  const kind = kinds.get(id);
  if (!kind) {
    kinds.set(id, kindFrom(version));
    return;
  }
  // An enabled plugin keeps its enabled version, once that version is the kind's; one whose
  // enabled version failed to load follows its pins like a plugin that is not enabled.
  const enabledVersion = enabled.find((ref) => ref.id === id)?.version;
  const holdsEnabled = enabledVersion !== undefined && kind.current.version === enabledVersion;
  if (!holdsEnabled && compareVersions(version.manifest.version, kind.current.version) > 0) {
    kinds.set(id, kindFrom(version));
    return;
  }
  try {
    kind.addVersion(version);
  } catch (error) {
    report(id, error);
  }
}

/** Installs the kinds in the layer set; a kind the set refuses is reported and dropped. */
function installKinds(): void {
  const next = [...kinds.values()];
  if (next.length === installed.length && next.every((kind, index) => installed[index] === kind)) {
    return;
  }
  installed = installRuntimeLayerKinds(next, (kind, error) => {
    const id = kind.current.id;
    kinds.delete(id);
    report(id, error);
  });
}

/**
 * Loads the shop's plugins (`GET /plugins`), each at its newest version, and installs their
 * kinds. Call before loading pins, so a plugin's kind is made from that version. When the
 * list cannot be read, no plugin is offered for new layers (logged).
 */
export async function loadEnabledRuntimePlugins(
  options: RuntimePluginLoadOptions = {},
): Promise<void> {
  const api = options.api ?? runtimePluginApi;
  let entries: Awaited<ReturnType<typeof api.listPlugins>> = [];
  try {
    entries = await withTimeout(api.listPlugins(), 'GET /plugins', options.timeoutMs);
  } catch (error) {
    console.error("[runtime plugins] could not list the shop's plugins", error);
  }
  const releases = releasesOf(entries);
  enabled = releases.map(({ manifest }) => ({ id: manifest.id, version: manifest.version }));
  const versions = await Promise.all(releases.map((release) => loadVersion(release, options)));
  for (const version of versions) if (version) addToKind(version);
  installKinds();
}

/**
 * Loads every version in `pins` that is not loaded yet (`POST /plugins/resolve`) and adds it
 * to its plugin's kind. A plugin without a kind (not the shop's) gets one from its newest
 * pinned version. Pins the shop has no such version for stay unloaded: their layers load as
 * unknown kinds (the editor says so when the artwork opens).
 */
export async function loadRuntimePluginPins(
  pins: readonly RuntimePluginPin[],
  options: RuntimePluginLoadOptions = {},
): Promise<void> {
  const wanted = pins.filter(
    (pin) => !loaded.has(pinKey(pin)) || !kinds.get(pin.id)?.hasVersion(pin),
  );
  if (wanted.length > 0) {
    const api = options.api ?? runtimePluginApi;
    let resolved: Awaited<ReturnType<typeof api.resolvePins>> = { versions: [], missing: [] };
    try {
      resolved = await withTimeout(
        api.resolvePins(wanted),
        'POST /plugins/resolve',
        options.timeoutMs,
      );
    } catch (error) {
      console.error('[runtime plugins] could not resolve the pinned versions', error);
    }
    for (const pin of resolved.missing) {
      console.warn(`[runtime plugins] ${pin.id}@${pin.version} is not published for this shop`);
    }
    // Only the versions asked for, with the bundle they pin.
    const asked = new Set(wanted.map(pinKey));
    const releases = releasesOf(resolved.versions).filter((release) =>
      asked.has(pinKey(pinOf(release.manifest))),
    );
    const versions = await Promise.all(releases.map((release) => loadVersion(release, options)));
    // Newest first: a kind made here takes its first version as current.
    const ordered = versions
      .filter((version): version is LoadedRuntimePlugin => version !== null)
      .sort((a, b) => compareVersions(b.manifest.version, a.manifest.version));
    for (const version of ordered) addToKind(version);
  }
  installKinds();
}

/** The kind of plugin `id`, when it is installed. */
export function runtimeLayerKind(id: string): RuntimeLayerKind | undefined {
  const kind = kinds.get(id);
  return kind && installed.includes(kind) ? kind : undefined;
}

/** The installed kinds of the shop's plugins at their newest version: the Element menu. */
export function enabledRuntimeLayerKinds(): RuntimeLayerKind[] {
  return enabled.flatMap((ref) => {
    const kind = runtimeLayerKind(ref.id);
    return kind && kind.current.version === ref.version ? [kind] : [];
  });
}

/** The toolbar icon URL of a loaded version, or null. */
export function runtimePluginIconUrl(pin: RuntimePluginPin): string | null {
  return icons.get(pinKey(pin)) ?? null;
}

/** The loaded version a layer pins, with its sandbox; `undefined` when not loaded. */
export function loadedRuntimePlugin(pin: RuntimePluginPin): LoadedRuntimePlugin | undefined {
  return loaded.get(pinKey(pin));
}

/** Disposes every sandbox and removes the runtime kinds from the layer set (tests). */
export function resetRuntimePlugins(): void {
  for (const plugin of loaded.values()) plugin.runtime.dispose();
  loaded.clear();
  icons.clear();
  loading.clear();
  kinds.clear();
  enabled = [];
  installed = installRuntimeLayerKinds([]);
}
