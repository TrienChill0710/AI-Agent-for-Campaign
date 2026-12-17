import { invalidNodeReason } from '@makeit-pod/core/artwork/bake/context';
import type {
  BakeContext,
  BakeOmission,
  BakeServices,
  LayerBaker,
} from '@makeit-pod/core/artwork/bake/types';
import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { runtimePluginIdOf } from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import {
  type BakedLayerContent,
  bakeLayerContent,
  sessionSourceUrl,
} from '@/lib/artwork/bakedLayerSpec';
import { editorMediaServices } from '@/lib/artwork/editorMediaServices';
import { type ImageSize, loadImageSize } from '@/lib/artwork/imageCache';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { rememberRuntimeLayerAssetUrls, runtimeAssetUrl } from './assetUrls';

/** What the canvas shows for a runtime plugin layer. */
export type RuntimeLayerContent =
  /**
   * `complete`: every image the plugin asked for had a file and a known size. An incomplete
   * bake is shown but not kept, so a later one draws the images once they are known.
   */
  | { status: 'ready'; content: BakedLayerContent; complete: boolean }
  /** The plugin drew nothing (its `bake` returned null). */
  | { status: 'empty' }
  /** The plugin declined to draw the layer, and said why (`{ omit }`). */
  | { status: 'omitted'; reason: string }
  /** The bake threw, ran out of time or memory, or drew a node core refuses (reported). */
  | { status: 'failed'; message: string };

const editorServices: BakeServices = { ...editorMediaServices, assetUrl: runtimeAssetUrl };

/** Longest wait for an image the plugin draws before baking without its size. */
const IMAGE_LOAD_TIMEOUT_MS = 8_000;

/** Loads an image into the editor's cache (where `imageSize` reads it); null on failure. */
function loadEditorImageSize(url: string): Promise<ImageSize | null> {
  return Promise.race([
    loadImageSize(sessionSourceUrl(url)),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), IMAGE_LOAD_TIMEOUT_MS)),
  ]);
}

export interface RuntimeContentOptions {
  services?: BakeServices;
  /** Loads an image so `services.imageSize` knows it; the editor's image cache by default. */
  loadImageSize?: (url: string) => Promise<ImageSize | null>;
}

/** The sources of the bake's images whose size `services` does not know. */
function unsizedSources(context: BakeContext, services: BakeServices): string[] {
  return Object.values(context.assets.sources).filter((url) => services.imageSize(url) === null);
}

/**
 * Every image of the bake has a source with a known size. A catalog image is not waited
 * for: the editor never has a URL for one (`runtimeAssetUrl`), so it would stay incomplete.
 */
export function isRuntimeBakeComplete(context: BakeContext, services: BakeServices): boolean {
  const { entries, sources } = context.assets;
  return (
    Object.entries(entries).every(([key, asset]) => key in sources || asset.scope === 'catalog') &&
    unsizedSources(context, services).length === 0
  );
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * What a bake of `layer` depends on: its pinned version, props and size. Moving, rotating,
 * flipping or fading the layer never re-bakes (the canvas frame does those).
 */
export function runtimeContentKey(
  layer: Pick<ArtworkRuntimePluginLayer, 'plugin' | 'props' | 'width' | 'height'>,
): string {
  const { id, version, sha256 } = layer.plugin;
  return JSON.stringify([id, version, sha256, layer.width, layer.height, layer.props]);
}

/**
 * `layer` baked as the render server bakes it, in its own `width × height` box (unplaced):
 * the plugin's `bake` call in the Web Worker, the node checked against the kind's limits.
 * A plugin learns an image's size in the bake (it fits the image by it): when an image it
 * asked for is not loaded yet, it is loaded and the layer baked again. Never throws; a
 * failure is reported to `onPluginError` and returned as `failed`.
 */
export async function bakeRuntimeLayerContent(
  layer: ArtworkRuntimePluginLayer,
  options: RuntimeContentOptions = {},
): Promise<RuntimeLayerContent> {
  const services = options.services ?? editorServices;
  const loadSize = options.loadImageSize ?? loadEditorImageSize;
  const definition = artworkLayerSet.forLayer(layer);
  if (!definition || runtimePluginIdOf(definition.kind) === undefined) {
    return {
      status: 'failed',
      message: `${layer.plugin.id}@${layer.plugin.version} is not loaded`,
    };
  }
  // The files its pattern image fields name, so the plugin's images can be drawn.
  rememberRuntimeLayerAssetUrls(layer);
  try {
    const baker = await artworkLayerSet.loadBaker(definition);
    if (!baker) return { status: 'failed', message: `${definition.kind} could not be loaded` };
    const bakeOnce = async () => {
      let omitted: readonly BakeOmission[] = [];
      // Read when the plugin has baked, before the images are loaded for painting (that
      // load fills the cache `imageSize` reads, so afterwards every size looks known).
      let unsized: string[] = [];
      let complete = false;
      const content = await bakeLayerContent(
        layer,
        baker as unknown as LayerBaker<ArtworkRuntimePluginLayer>,
        services,
        { width: layer.width, height: layer.height },
        {
          check: (node, context) => invalidNodeReason(node, context, definition.nodeLimits),
          onOmitted: (left) => {
            omitted = left;
          },
          onBaked: (context) => {
            unsized = unsizedSources(context, services);
            complete = isRuntimeBakeComplete(context, services);
          },
        },
      );
      return { content, omitted, unsized, complete };
    };

    let attempt = await bakeOnce();
    if (attempt.unsized.length > 0) {
      // Usually loaded by now, for painting the first bake; then this is immediate.
      const sizes = await Promise.all(attempt.unsized.map((url) => loadSize(url)));
      if (sizes.some((size) => size !== null)) attempt = await bakeOnce();
    }

    const { content, omitted, complete } = attempt;
    if (content) return { status: 'ready', content, complete };
    const reason = omitted.find((omission) => omission.layerId === layer.id)?.reason;
    return reason ? { status: 'omitted', reason } : { status: 'empty' };
  } catch (error) {
    artworkLayerSet.reportError({ kind: definition.kind, stage: 'bake', layerId: layer.id, error });
    return { status: 'failed', message: messageOf(error) };
  }
}

const MAX_CACHED = 16;
/** Recent complete bakes by `runtimeContentKey`, so a remounted item shows at once. */
const cached = new Map<string, BakedLayerContent>();
const pending = new Map<string, Promise<RuntimeLayerContent>>();

/** The cached bake for `key`, or null. */
export function peekRuntimeLayerContent(key: string): BakedLayerContent | null {
  return cached.get(key) ?? null;
}

/**
 * `bakeRuntimeLayerContent`, shared while running; a complete bake is kept by
 * `runtimeContentKey`.
 */
export function loadRuntimeLayerContent(
  layer: ArtworkRuntimePluginLayer,
  options?: RuntimeContentOptions,
): Promise<RuntimeLayerContent> {
  const key = runtimeContentKey(layer);
  const hit = cached.get(key);
  if (hit) return Promise.resolve({ status: 'ready', content: hit, complete: true });
  const running = pending.get(key);
  if (running) return running;
  const started = bakeRuntimeLayerContent(layer, options)
    .then((result) => {
      if (result.status === 'ready' && result.complete) {
        cached.set(key, result.content);
        if (cached.size > MAX_CACHED) {
          const oldest = cached.keys().next().value;
          if (oldest !== undefined) cached.delete(oldest);
        }
      }
      return result;
    })
    .finally(() => pending.delete(key));
  pending.set(key, started);
  return started;
}
