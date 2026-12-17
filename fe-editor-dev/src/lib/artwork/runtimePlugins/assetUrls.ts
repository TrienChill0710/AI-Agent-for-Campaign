import { mediaPathOf } from '@makeit-pod/core/artwork/bake/assets';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { runtimePluginIdOf } from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import { fieldsWithRole } from '@makeit-pod/core/artwork/plugin/runtime/propsSchema';
import type { RenderAsset } from '@makeit-pod/core/renderSpec/schema/spec';
import { sessionSourceUrl } from '@/lib/artwork/bakedLayerSpec';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { loadedRuntimePlugin } from './registry';

/**
 * The editor's `BakeServices.assetUrl` for runtime plugins. Core never draws a URL a plugin
 * gives: it names the file (a media path, an artwork upload id) and asks the app for the URL.
 * Props are partly the plugin's own writing (its defaults, `migrate`, `personalization.apply`),
 * so the editor answers only with URLs of its own stored media (`isMediaHostUrl`):
 * those held by the layer's pattern image fields, uploads picked in the panel, and the
 * session paths it gave a buyer preview's local photos (`sessionSourceAlias`). A plugin
 * naming any other file, or a file on another host, gets no URL: it can never make the
 * editor call out.
 */

const MAX_URLS = 500;
const mediaUrls = new Map<string, string>();
const artworkAssetUrls = new Map<number, string>();

/** The entries of a comma-separated env value, quotes and blanks removed. */
function envList(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((entry) => entry.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

/** `NEXT_PUBLIC_MEDIA_BASE_URLS`: where stored media files live (`https://…/editor/media/`). */
function mediaBaseUrls(): string[] {
  return envList(process.env.NEXT_PUBLIC_MEDIA_BASE_URLS).flatMap((entry) => {
    try {
      const { href } = new URL(entry);
      return [href.endsWith('/') ? href : `${href}/`];
    } catch {
      return [];
    }
  });
}

/** The origins of `NEXT_PUBLIC_IMAGE_DOMAINS`, the fallback when no media base URL is set. */
function imageDomainOrigins(): Set<string> {
  const origins = new Set<string>();
  for (const entry of envList(process.env.NEXT_PUBLIC_IMAGE_DOMAINS)) {
    try {
      origins.add(new URL(entry).origin);
    } catch {
      // Not a URL: ignored.
    }
  }
  return origins;
}

/**
 * `true` for a stored media file of the app: under one of `NEXT_PUBLIC_MEDIA_BASE_URLS`
 * (compared after the URL is normalised, so `..` cannot climb out), or, when none is set, on
 * an origin of `NEXT_PUBLIC_IMAGE_DOMAINS` other than the editor's own (whose requests would
 * carry the user's cookies).
 */
export function isMediaHostUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const bases = mediaBaseUrls();
  if (bases.length > 0) return bases.some((base) => parsed.href.startsWith(base));
  if (typeof location !== 'undefined' && parsed.origin === location.origin) return false;
  return imageDomainOrigins().has(parsed.origin);
}

let version = 0;
const listeners = new Set<() => void>();

/** Calls `listener` whenever a new URL is learnt; returns the unsubscribe. */
export function subscribeRuntimeAssetUrls(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Raised on every new URL: a snapshot for `useSyncExternalStore`. */
export function runtimeAssetUrlsVersion(): number {
  return version;
}

/**
 * Stores `url` for `key` (the latest URL wins) and tells subscribers only when the key is
 * new: a known file whose URL changes (another query, a re-signed link) draws the same, so
 * it must not set every incomplete bake off again (two URLs of one file would flip-flop).
 */
function remember<K>(map: Map<K, string>, key: K, url: string): void {
  const isNew = !map.has(key);
  map.delete(key);
  map.set(key, url);
  if (map.size > MAX_URLS) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  if (!isNew) return;
  version += 1;
  for (const listener of listeners) listener();
}

/** `true` when the URL of artwork upload `id` is known. */
export function isArtworkAssetUrlKnown(id: number): boolean {
  return artworkAssetUrls.has(id);
}

/**
 * Remembers the files `layer`'s pattern image fields hold (by the schema of the version it
 * pins), each by its media path, when it is on a media host. Other props are ignored.
 * Returns the URLs the layer's images load from (its uploads too, when known).
 */
export function rememberRuntimeLayerAssetUrls(layer: ArtworkRuntimePluginLayer): string[] {
  const schema = loadedRuntimePlugin(layer.plugin)?.manifest.propsSchema;
  if (!schema) return [];
  const urls: string[] = [];
  for (const { value } of fieldsWithRole(schema, layer.props, 'patternImage')) {
    if (typeof value !== 'string' || !isMediaHostUrl(value)) continue;
    const path = mediaPathOf(value);
    if (!path) continue;
    remember(mediaUrls, path, value);
    urls.push(value);
  }
  for (const { value } of fieldsWithRole(schema, layer.props, 'artworkAsset')) {
    const url = typeof value === 'number' ? artworkAssetUrls.get(value) : undefined;
    if (url) urls.push(url);
  }
  return urls;
}

/**
 * `rememberRuntimeLayerAssetUrls` for every runtime plugin layer among `layers` (objects'
 * children included), before a board is baked; returns the URLs to load first.
 */
export function rememberRuntimeAssetUrlsIn(layers: readonly unknown[], depth = 0): string[] {
  if (depth > 32) return [];
  return layers.flatMap((layer) => {
    const children = (layer as { layers?: unknown }).layers;
    if (Array.isArray(children)) return rememberRuntimeAssetUrlsIn(children, depth + 1);
    const definition = artworkLayerSet.forLayer(layer);
    return definition && runtimePluginIdOf(definition.kind) !== undefined
      ? rememberRuntimeLayerAssetUrls(layer as ArtworkRuntimePluginLayer)
      : [];
  });
}

/** Remembers the URL of an artwork upload picked for a plugin field (`x-makeit: artworkAsset`). */
export function rememberArtworkAssetUrl(id: number, url: string): void {
  if (isMediaHostUrl(url)) remember(artworkAssetUrls, id, url);
}

/** The URL the editor loads `asset` from, or null when it holds none for it. */
export function runtimeAssetUrl(asset: RenderAsset): string | null {
  switch (asset.scope) {
    case 'media':
      // A buyer preview photo: keep the session path, which the bake loads back as the
      // local file (`bakeLayerContent` → `sessionSourceUrl`). Only paths the editor made.
      if (sessionSourceUrl(asset.path) !== asset.path) return asset.path;
      return mediaUrls.get(asset.path) ?? null;
    case 'artwork':
      return artworkAssetUrls.get(asset.id) ?? null;
    default:
      return null;
  }
}

/** Forgets every URL (tests). */
export function clearRuntimeAssetUrls(): void {
  mediaUrls.clear();
  artworkAssetUrls.clear();
}
