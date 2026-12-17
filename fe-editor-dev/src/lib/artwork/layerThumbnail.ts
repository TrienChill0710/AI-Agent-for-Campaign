import { bakeImageLayer } from '@makeit-pod/core/artwork/layers/image/bake';
import {
  type ArtworkImageLayer,
  isArtworkImageLayer,
} from '@makeit-pod/core/artwork/layers/image/schema';
import { isArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/schema';
import { isArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import { bakeVectorLayer } from '@makeit-pod/core/artwork/layers/vector/bake';
import {
  type ArtworkVectorLayer,
  isArtworkVectorLayer,
} from '@makeit-pod/core/artwork/layers/vector/schema';
import type { SyncLayerBaker } from '@makeit-pod/core/artwork/bake/types';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { isSessionOnlySrc } from '@makeit-pod/core/shared/mediaPath';
import { type BakedContentResult, DEGRADED_RETRY_DELAYS_MS } from '@/lib/artwork/bakedContentCache';
import {
  type BakedLayerContent,
  bakeLayerContent,
  sessionSourceAlias,
} from '@/lib/artwork/bakedLayerSpec';
import { knownCrosswordPatternAssetId, loadCrosswordContent } from '@/lib/artwork/crossword/render';
import { editorMediaServices } from '@/lib/artwork/editorMediaServices';
import { loadImage } from '@/lib/artwork/imageCache';
import { rasteriseBakedContent, releaseCanvas } from '@/lib/artwork/rasteriseBakedContent';
import { loadStarMapContent } from '@/lib/artwork/starMap/render';

const THUMBNAIL_PIXELS = 64;
const MAX_ASPECT = 8;
const MAX_THUMBNAILS = 300;
const RENDER_TIMEOUT_MS = 15000;

type ThumbnailFit = 'cover' | 'contain';

type ThumbnailState = 'ready' | 'degraded' | 'failed';

export interface LayerThumbnailSource {
  signature: string;
  fit: ThumbnailFit;
  flipX: boolean;
  flipY: boolean;
  stretchAspect?: number;
  bake: () => Promise<BakedContentResult>;
}

export interface LayerThumbnailEntry {
  signature: string;
  url: string | null;
  state: ThumbnailState;
}

type MediaLayer = ArtworkImageLayer | ArtworkVectorLayer;

type BoxedLayer = {
  width: number;
  height: number;
  transform?: { flipX?: boolean; flipY?: boolean };
};

const jsonByValue = new WeakMap<object, string>();

function contentJson(value: object): string {
  const known = jsonByValue.get(value);
  if (known !== undefined) return known;
  const json = JSON.stringify(value);
  jsonByValue.set(value, json);
  return json;
}

const isBoxed = (layer: unknown): layer is BoxedLayer =>
  typeof (layer as BoxedLayer).width === 'number' &&
  typeof (layer as BoxedLayer).height === 'number';

function boxAspect(layer: BoxedLayer): number {
  return layer.width / Math.max(layer.height, 1);
}

function flipsOf(layer: BoxedLayer): { flipX: boolean; flipY: boolean } {
  return { flipX: layer.transform?.flipX === true, flipY: layer.transform?.flipY === true };
}

function imageContentSrc(layer: ArtworkImageLayer): string | null {
  const src = layer.src ?? (typeof layer.config?.src === 'string' ? layer.config.src : '');
  if (!src) return null;
  if (layer.config?.placeholder === true && !layer.config.testedWithImage) return null;
  return src;
}

function mediaSignature(kind: string, layer: MediaLayer, src: string): string {
  const fill = isArtworkVectorLayer(layer) && layer.colorMode === 'single' ? layer.fill : undefined;
  const { flipX, flipY } = flipsOf(layer);
  return [
    kind,
    src,
    layer.artworkAssetId ?? '',
    layer.assetId ?? '',
    boxAspect(layer).toFixed(3),
    layer.naturalWidth ?? '',
    layer.naturalHeight ?? '',
    flipX ? 1 : 0,
    flipY ? 1 : 0,
    fill ? `${fill.hex}/${fill.alpha ?? 100}` : '',
  ].join('|');
}

async function bakeMedia<Layer extends MediaLayer>(
  layer: Layer,
  src: string,
  bake: SyncLayerBaker<Layer>,
): Promise<BakedContentResult> {
  const bakeSrc = isSessionOnlySrc(src) ? sessionSourceAlias(src) : src;
  const bakeable = bakeSrc === layer.src ? layer : { ...layer, src: bakeSrc };
  if (!(layer.naturalWidth && layer.naturalHeight)) await loadImage(src);
  const content = await bakeLayerContent(bakeable, bake, editorMediaServices, {
    width: layer.width,
    height: layer.height,
  });
  return { content };
}

function mediaSource<Layer extends MediaLayer>(
  kind: string,
  layer: Layer,
  src: string,
  fit: ThumbnailFit,
  bake: SyncLayerBaker<Layer>,
): LayerThumbnailSource {
  return {
    signature: mediaSignature(kind, layer, src),
    fit,
    ...flipsOf(layer),
    bake: () => bakeMedia(layer, src, bake),
  };
}

function bakedSource(
  kind: string,
  layer: BoxedLayer,
  content: object,
  bake: () => Promise<BakedContentResult>,
  options: { stretched?: boolean; variant?: string | number | null } = {},
): LayerThumbnailSource {
  const flips = flipsOf(layer);
  const stretchAspect = options.stretched ? boxAspect(layer) : undefined;
  return {
    signature: [
      kind,
      contentJson(content),
      flips.flipX ? 1 : 0,
      flips.flipY ? 1 : 0,
      stretchAspect?.toFixed(3) ?? '',
      options.variant ?? '',
    ].join('|'),
    fit: 'contain',
    ...flips,
    stretchAspect,
    bake,
  };
}

/** A layer plugin's thumbnail: what its baked content depends on, and how to bake it. */
export interface BakedThumbnail {
  kind: string;
  content: object;
  load: () => Promise<BakedContentResult>;
}

/**
 * How to draw `layer`'s thumbnail: the built-in kinds here, a layer plugin's from `baked` (its
 * layer UI's `thumbnail`). Null = the layer shows its icon.
 */
export function layerThumbnailSource(
  layer: ArtworkPersistedLayer,
  baked?: BakedThumbnail,
): LayerThumbnailSource | null {
  if (isArtworkVectorLayer(layer)) {
    return layer.src ? mediaSource('vector', layer, layer.src, 'contain', bakeVectorLayer) : null;
  }
  if (isArtworkImageLayer(layer)) {
    const src = imageContentSrc(layer);
    return src ? mediaSource('image', layer, src, 'cover', bakeImageLayer) : null;
  }
  if (isArtworkStarMapLayer(layer)) {
    return bakedSource('starmap', layer, layer.starMap, () => loadStarMapContent(layer), {
      stretched: true,
    });
  }
  if (isArtworkCrosswordLayer(layer)) {
    return bakedSource('crossword', layer, layer.crossword, () => loadCrosswordContent(layer), {
      variant: knownCrosswordPatternAssetId(layer),
    });
  }
  if (baked && isBoxed(layer)) return bakedSource(baked.kind, layer, baked.content, baked.load);
  return null;
}

function hasEveryAsset(content: BakedLayerContent): boolean {
  return Object.keys(content.placed.spec.assets).every((key) => content.assets.has(key));
}

function drawnSize(
  content: BakedLayerContent,
  source: LayerThumbnailSource,
): { width: number; height: number } {
  const { width, height } = content.placed.pixelSize;
  if (!source.stretchAspect) return { width, height };
  const aspect = Math.min(Math.max(source.stretchAspect, 1 / MAX_ASPECT), MAX_ASPECT);
  return { width: height * aspect, height };
}

function paintThumbnail(content: BakedLayerContent, source: LayerThumbnailSource): string | null {
  const { width, height } = drawnSize(content, source);
  if (!(width > 0 && height > 0)) return null;
  const longest = Math.max(width, height);
  const shortest = Math.min(width, height);
  const scale =
    source.fit === 'cover'
      ? Math.min(THUMBNAIL_PIXELS / shortest, (THUMBNAIL_PIXELS * MAX_ASPECT) / longest)
      : THUMBNAIL_PIXELS / longest;
  const drawn = rasteriseBakedContent(
    content,
    Math.max(1, Math.round(width * scale)),
    Math.max(1, Math.round(height * scale)),
  );
  if (!drawn) return null;
  const canvas = document.createElement('canvas');
  canvas.width = THUMBNAIL_PIXELS;
  canvas.height = THUMBNAIL_PIXELS;
  try {
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.translate(THUMBNAIL_PIXELS / 2, THUMBNAIL_PIXELS / 2);
    context.scale(source.flipX ? -1 : 1, source.flipY ? -1 : 1);
    context.drawImage(drawn, -drawn.width / 2, -drawn.height / 2);
    return canvas.toDataURL('image/png');
  } finally {
    releaseCanvas(drawn);
    releaseCanvas(canvas);
  }
}

type RenderResult = { url: string | null; degraded: boolean };

async function renderThumbnail(source: LayerThumbnailSource): Promise<RenderResult> {
  const { content, degraded = false } = await source.bake();
  if (!content || !hasEveryAsset(content)) return { url: null, degraded };
  return { url: paintThumbnail(content, source), degraded };
}

async function renderWithTimeout(source: LayerThumbnailSource): Promise<RenderResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Layer thumbnail timed out')), RENDER_TIMEOUT_MS);
  });
  try {
    return await Promise.race([renderThumbnail(source), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

const entries = new Map<string, LayerThumbnailEntry>();
const requested = new Map<string, string>();
const listeners = new Map<string, Set<() => void>>();
const retryTimers = new Map<string, ReturnType<typeof setTimeout>>();
let queue: Promise<void> = Promise.resolve();
let newestLayerId: string | null = null;

function notify(layerId: string) {
  for (const listener of [...(listeners.get(layerId) ?? [])]) {
    try {
      listener();
    } catch (error) {
      console.error('Layer thumbnail listener failed', error);
    }
  }
}

function evictUnwatched() {
  if (entries.size <= MAX_THUMBNAILS) return;
  for (const layerId of entries.keys()) {
    if (listeners.has(layerId)) continue;
    entries.delete(layerId);
    if (entries.size <= MAX_THUMBNAILS) return;
  }
}

function remember(layerId: string, entry: LayerThumbnailEntry) {
  entries.delete(layerId);
  entries.set(layerId, entry);
  newestLayerId = layerId;
  evictUnwatched();
}

function cancelRetry(layerId: string) {
  const timer = retryTimers.get(layerId);
  if (timer === undefined) return;
  clearTimeout(timer);
  retryTimers.delete(layerId);
}

const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve));

function enqueue(layerId: string, source: LayerThumbnailSource, attempt: number) {
  requested.set(layerId, source.signature);
  queue = queue
    .then(() => renderRequested(layerId, source, attempt))
    .catch((error) => console.error('Layer thumbnail render failed', error));
}

function scheduleDegradedRetry(layerId: string, source: LayerThumbnailSource, attempt: number) {
  const delay = DEGRADED_RETRY_DELAYS_MS[attempt];
  if (delay === undefined) return;
  cancelRetry(layerId);
  retryTimers.set(
    layerId,
    setTimeout(() => {
      retryTimers.delete(layerId);
      const entry = entries.get(layerId);
      const isStillDegraded = entry?.state === 'degraded' && entry.signature === source.signature;
      if (!isStillDegraded || !listeners.has(layerId) || requested.has(layerId)) return;
      enqueue(layerId, source, attempt + 1);
    }, delay),
  );
}

async function renderRequested(layerId: string, source: LayerThumbnailSource, attempt: number) {
  if (requested.get(layerId) !== source.signature) return;
  if (!listeners.has(layerId)) {
    requested.delete(layerId);
    return;
  }
  await nextTask();
  let result: RenderResult | null = null;
  try {
    result = await renderWithTimeout(source);
  } catch {
    result = null;
  }
  if (requested.get(layerId) !== source.signature) return;
  requested.delete(layerId);
  const state: ThumbnailState = !result?.url ? 'failed' : result.degraded ? 'degraded' : 'ready';
  remember(layerId, { signature: source.signature, url: result?.url ?? null, state });
  if (state === 'degraded') scheduleDegradedRetry(layerId, source, attempt);
  notify(layerId);
}

export function getLayerThumbnail(layerId: string): LayerThumbnailEntry | undefined {
  const entry = entries.get(layerId);
  if (entry && newestLayerId !== layerId) {
    entries.delete(layerId);
    entries.set(layerId, entry);
    newestLayerId = layerId;
  }
  return entry;
}

export function subscribeLayerThumbnail(layerId: string, listener: () => void): () => void {
  const set = listeners.get(layerId) ?? new Set<() => void>();
  set.add(listener);
  listeners.set(layerId, set);
  return () => {
    set.delete(listener);
    if (set.size > 0) return;
    listeners.delete(layerId);
    cancelRetry(layerId);
    evictUnwatched();
  };
}

export function requestLayerThumbnail(layerId: string, source: LayerThumbnailSource): void {
  const entry = entries.get(layerId);
  if (entry?.state === 'ready' && entry.signature === source.signature) {
    requested.delete(layerId);
    return;
  }
  if (requested.get(layerId) === source.signature) return;
  cancelRetry(layerId);
  enqueue(layerId, source, 0);
}

export function forgetLayerThumbnail(layerId: string): void {
  requested.delete(layerId);
  cancelRetry(layerId);
  if (entries.delete(layerId)) notify(layerId);
}

export function pruneLayerThumbnails(liveLayerIds: ReadonlySet<string>): void {
  for (const layerId of [...entries.keys(), ...requested.keys()]) {
    if (!liveLayerIds.has(layerId)) forgetLayerThumbnail(layerId);
  }
}
