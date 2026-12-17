import { createBakeContext } from '@makeit-pod/core/artwork/bake/context';
import type {
  BakeContext,
  BakeOmission,
  BakeServices,
  LayerBaker,
  SyncLayerBaker,
} from '@makeit-pod/core/artwork/bake/types';
import type { RenderNode } from '@makeit-pod/core/renderSpec/schema/node';
import { type PlacedSpec, placeOnBoard } from '@makeit-pod/core/renderSpec/schema/placed';
import {
  RENDER_SPEC_VERSION,
  type RenderAssetKey,
  type RenderSpec,
} from '@makeit-pod/core/renderSpec/schema/spec';
import { loadRenderSpecAssets } from '@/lib/artwork/renderSpecAssets';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

/** The placement fields a baker reads; the content is baked with them reset. */
interface PlacedLayer {
  xCoordinate: number;
  yCoordinate: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  transform: { flipX: boolean; flipY: boolean };
}

/** A layer's baked content and the images it draws, for `BakedContentShape` to paint. */
export interface BakedLayerContent {
  /** The content at one output pixel per unit: `pixelSize` is the baked box. */
  placed: PlacedSpec;
  assets: Map<RenderAssetKey, HTMLImageElement>;
}

/** A layer's baked content before its assets are loaded: the URL of each asset it draws. */
export interface BakedLayerSpec {
  placed: PlacedSpec;
  sources: Record<RenderAssetKey, string>;
}

type Box = { width: number; height: number };

/** The layer in a `width × height` box at the origin, unrotated, unflipped and opaque. */
function localLayer<Layer extends PlacedLayer>(layer: Layer, { width, height }: Box): Layer {
  return {
    ...layer,
    xCoordinate: 0,
    yCoordinate: 0,
    width,
    height,
    rotation: 0,
    opacity: 100,
    transform: { ...layer.transform, flipX: false, flipY: false },
  };
}

function specOf(
  node: RenderNode,
  assets: RenderSpec['assets'],
  { width, height }: Box,
): RenderSpec {
  return { version: RENDER_SPEC_VERSION, board: { width, height }, assets, nodes: [node] };
}

/**
 * A layer's content as the render server bakes it: the layer baked in a `width × height`
 * box at the origin, unrotated, unflipped and opaque (the item's frame places, rotates
 * and fades it), with its assets loaded from the URLs the bake reports. Null when baking
 * omits the layer.
 */
export interface BakeLayerContentOptions {
  /**
   * Why the baked node cannot be drawn (plugin output, checked as core checks it), or null;
   * a reason makes the bake throw it.
   */
  check?: (node: RenderNode, context: BakeContext) => string | null;
  /** Receives what the bake left out, when it omits the layer. */
  onOmitted?: (omitted: readonly BakeOmission[]) => void;
  /** Receives the bake's context once it has baked (its assets and their sources). */
  onBaked?: (context: BakeContext) => void;
}

export async function bakeLayerContent<Layer extends PlacedLayer>(
  layer: Layer,
  bake: LayerBaker<Layer>,
  services: BakeServices,
  box: Box,
  options: BakeLayerContentOptions = {},
): Promise<BakedLayerContent | null> {
  const context = createBakeContext(artworkLayerSet, services);
  const node = await bake(localLayer(layer, box), context);
  options.onBaked?.(context);
  if (!node) {
    options.onOmitted?.(context.omitted);
    return null;
  }
  const invalid = options.check?.(node, context);
  if (invalid) throw new Error(invalid);
  const spec = specOf(node, context.assets.entries, box);
  // Session-only sources (buyer-preview photos) were baked under an alias: load the real URL.
  const sources = Object.fromEntries(
    Object.entries(context.assets.sources).map(([key, url]) => [key, sessionSourceUrl(url)]),
  );
  const assets = await loadRenderSpecAssets(spec, sources);
  return { placed: placeOnBoard(spec, { dpi: 72 }), assets };
}

/**
 * `bakeLayerContent` for a baker that needs nothing loaded, without loading the assets:
 * cheap enough to run on every draw, so the content follows a live resize. Null when
 * baking omits the layer.
 */
export function bakeLayerSpec<Layer extends PlacedLayer>(
  layer: Layer,
  bake: SyncLayerBaker<Layer>,
  services: BakeServices,
  box: Box,
): BakedLayerSpec | null {
  const context = createBakeContext(artworkLayerSet, services);
  const node = bake(localLayer(layer, box), context);
  if (!node) return null;
  return {
    placed: placeOnBoard(specOf(node, context.assets.entries, box), { dpi: 72 }),
    sources: context.assets.sources,
  };
}

/** Session-only sources aliased so far, by URL; a few per editing session. */
const MAX_SESSION_ALIASES = 100;
const aliasByUrl = new Map<string, string>();
const urlByAlias = new Map<string, string>();
let aliasCount = 0;

/**
 * A media path standing for a session-only source (`blob:`/`data:` — a test image, a
 * preview). Such a source is never saved and the baker only draws stored files, so the
 * editor bakes it under this path and loads it back from `sessionSourceUrl`.
 */
export function sessionSourceAlias(url: string): string {
  const known = aliasByUrl.get(url);
  if (known) return known;
  const alias = `media/session/s${++aliasCount}`;
  aliasByUrl.set(url, alias);
  urlByAlias.set(alias, url);
  if (aliasByUrl.size > MAX_SESSION_ALIASES) {
    const [oldestUrl, oldestAlias] = aliasByUrl.entries().next().value ?? [];
    if (oldestUrl !== undefined) aliasByUrl.delete(oldestUrl);
    if (oldestAlias !== undefined) urlByAlias.delete(oldestAlias);
  }
  return alias;
}

/** The session-only URL behind an alias from `sessionSourceAlias`, else `source` itself. */
export function sessionSourceUrl(source: string): string {
  return urlByAlias.get(source) ?? source;
}
