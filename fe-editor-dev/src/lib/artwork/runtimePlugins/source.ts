import type { RuntimePluginPin } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import {
  parseRuntimePluginManifest,
  type RuntimePluginManifest,
} from '@makeit-pod/core/artwork/plugin/runtime/manifest';
import { assertBundleMatches } from '@makeit-pod/core/artwork/plugin/runtime/runtime';
import { RuntimePlugins } from '@/lib/api/sdk.gen';
import type {
  RuntimePluginVersionResponseDto,
  RuntimePluginsControllerListPluginsResponse,
} from '@/lib/api/types.gen';

/**
 * Where the editor gets runtime layer plugins: the plugin registry of the backend. The shop's
 * plugins (the ones offered for new layers) come from `GET /plugins`, the versions an artwork
 * pins from `POST /plugins/resolve`; each version's bundle is an immutable public file,
 * checked against the sha256 its manifest pins.
 */

/** One version of a runtime plugin, as the registry publishes it. */
export interface RuntimePluginRelease {
  manifest: RuntimePluginManifest;
  /** The bundle's public URL; its content never changes. */
  bundleUrl: string;
  /** The toolbar icon's public URL (an SVG is stored sanitised), or null. */
  iconUrl: string | null;
}

/** A plugin id at the version new layers are made with. */
export interface RuntimePluginRef {
  id: string;
  version: string;
}

/** The registry calls the editor makes (the backend API; tests pass their own). */
export interface RuntimePluginApi {
  /** The shop's plugins, each at its newest version. */
  listPlugins(): Promise<RuntimePluginVersionResponseDto[]>;
  /** The versions `pins` name, and the pins the shop has no such version for. */
  resolvePins(pins: readonly RuntimePluginPin[]): Promise<{
    versions: RuntimePluginVersionResponseDto[];
    missing: RuntimePluginPin[];
  }>;
}

export interface RuntimePluginSourceOptions {
  api?: RuntimePluginApi;
  fetcher?: typeof fetch;
  /** Longest wait for one request, in ms (10 s by default); past it the load fails. */
  timeoutMs?: number;
}

const REQUEST_TIMEOUT_MS = 10_000;
const LIST_PAGE_SIZE = 100;
/** Most pins `POST /plugins/resolve` takes at once. */
const RESOLVE_BATCH = 200;

/** The backend's registry. */
export const runtimePluginApi: RuntimePluginApi = {
  async listPlugins() {
    const versions: RuntimePluginVersionResponseDto[] = [];
    let page: number | undefined = 1;
    while (page) {
      const response: { data: RuntimePluginsControllerListPluginsResponse } =
        await RuntimePlugins.runtimePluginsControllerListPlugins({
          query: { page, limit: LIST_PAGE_SIZE },
          throwOnError: true,
        });
      versions.push(...response.data.data.data);
      page = response.data.data.pagination.nextPage;
    }
    return versions;
  },
  async resolvePins(pins) {
    const versions: RuntimePluginVersionResponseDto[] = [];
    const missing: RuntimePluginPin[] = [];
    for (let start = 0; start < pins.length; start += RESOLVE_BATCH) {
      const response = await RuntimePlugins.runtimePluginsControllerResolvePins({
        body: { pins: pins.slice(start, start + RESOLVE_BATCH) },
        throwOnError: true,
      });
      versions.push(...response.data.data.versions);
      missing.push(...response.data.data.missing);
    }
    return { versions, missing };
  },
};

/**
 * `promise`, or a rejection once `timeoutMs` has passed: an artwork must not wait for a
 * stalled registry.
 */
export function withTimeout<T>(
  promise: Promise<T>,
  what: string,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`${what}: no answer in ${timeoutMs} ms`)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * The release a registry entry describes, its manifest checked by core and matching the
 * entry (id, version, sha256). Throws when it does not.
 */
export function releaseOf(entry: RuntimePluginVersionResponseDto): RuntimePluginRelease {
  const parsed = parseRuntimePluginManifest(entry.manifest);
  const what = `${entry.pluginId}@${entry.version}`;
  if (!parsed.ok) throw new Error(`${what}: invalid manifest: ${parsed.errors.join('; ')}`);
  const { manifest } = parsed;
  if (
    manifest.id !== entry.pluginId ||
    manifest.version !== entry.version ||
    manifest.bundle.sha256 !== entry.sha256
  ) {
    throw new Error(`${what}: the manifest is ${manifest.id}@${manifest.version}`);
  }
  return { manifest, bundleUrl: entry.bundleUrl, iconUrl: entry.iconUrl };
}

/**
 * The file at `url` as text. A request that does not answer within `timeoutMs` is aborted
 * and fails, like a missing file.
 */
async function fetchText(
  url: string,
  fetcher: typeof fetch,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    return await response.text();
  } catch (error) {
    if (controller.signal.aborted) throw new Error(`${url}: did not answer in ${timeoutMs} ms`);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** Bundles by sha256: a published version never changes, so a hash is fetched once. */
const bundles = new Map<string, Promise<string>>();
const CACHE_NAME = 'makeit-runtime-plugins';

/** Cache Storage when the browser has it (kept across reloads); `null` otherwise. */
async function openBundleCache(): Promise<Cache | null> {
  try {
    return typeof caches === 'undefined' ? null : await caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

const cacheKey = (sha256: string) => `/__runtime-plugin-bundles/${sha256}.js`;

async function loadBundle(
  release: RuntimePluginRelease,
  options: RuntimePluginSourceOptions,
): Promise<string> {
  const { manifest } = release;
  const { sha256 } = manifest.bundle;
  const cache = await openBundleCache();
  const cached = await cache
    ?.match(cacheKey(sha256))
    .then((response) => response?.text())
    .catch(() => undefined);
  if (cached !== undefined) {
    try {
      await assertBundleMatches(manifest, cached);
      return cached;
    } catch {
      // A damaged entry: fetch the bundle again.
    }
  }
  const code = await fetchText(release.bundleUrl, options.fetcher ?? fetch, options.timeoutMs);
  await assertBundleMatches(manifest, code);
  await cache?.put(cacheKey(sha256), new Response(code)).catch(() => undefined);
  return code;
}

/**
 * The bundle `release` pins, checked against its sha256 and cached by it. Throws when the
 * file is missing, does not answer, or its hash differs; a failure is not cached.
 */
export function fetchRuntimePluginBundle(
  release: RuntimePluginRelease,
  options: RuntimePluginSourceOptions = {},
): Promise<string> {
  const { sha256 } = release.manifest.bundle;
  const known = bundles.get(sha256);
  if (known) return known;
  const loading = loadBundle(release, options);
  bundles.set(sha256, loading);
  loading.catch(() => bundles.delete(sha256));
  return loading;
}

/**
 * The bundle of a version already loaded (`fetchRuntimePluginBundle` ran for it): what the
 * bake worker is sent. Rejects when it was never fetched.
 */
export function loadedRuntimePluginBundle(manifest: RuntimePluginManifest): Promise<string> {
  return (
    bundles.get(manifest.bundle.sha256) ??
    Promise.reject(new Error(`${manifest.id}@${manifest.version}: bundle not loaded`))
  );
}

/** Forgets the bundles fetched so far (tests). */
export function clearRuntimePluginBundleCache(): void {
  bundles.clear();
}
