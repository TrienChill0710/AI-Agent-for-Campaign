import { bakeLayout } from '@makeit-pod/core/artwork/bake/bakeLayout';
import type { BakeOmission, BakeServices } from '@makeit-pod/core/artwork/bake/types';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import { paintPlacedSpec } from '@makeit-pod/core/painter/paintPlacedSpec';
import type { RenderContext2D, RenderLayer } from '@makeit-pod/core/painter/types';
import { placeOnBoard } from '@makeit-pod/core/renderSpec/schema/placed';
import type { RenderAssetKey } from '@makeit-pod/core/renderSpec/schema/spec';
import { sessionSourceUrl } from '@/lib/artwork/bakedLayerSpec';
import { getCachedImage, imageSizeOf, loadImage } from '@/lib/artwork/imageCache';
import { loadRenderSpecAssets } from '@/lib/artwork/renderSpecAssets';
import { editorStarMapServices } from '@/lib/artwork/starMap/render';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import {
  rememberRuntimeAssetUrlsIn,
  runtimeAssetUrl,
} from '@/lib/artwork/runtimePlugins/assetUrls';

/** The board's resolution label; the texture's pixel size is set by `scale`. */
const TEXTURE_DPI = 300;

/** A board drawn as the render server draws it, ready to put on a mockup print area. */
export interface ArtworkTexture {
  canvas: HTMLCanvasElement;
  /** Texture pixels per board unit. */
  scale: number;
  omitted: BakeOmission[];
  missingAssets: RenderAssetKey[];
}

/** The largest scale that fits a `board` into `limit` pixels, keeping its aspect. */
export function artworkTextureScale(
  board: { width: number; height: number },
  limit: { width: number; height: number },
): number {
  if (board.width <= 0 || board.height <= 0) return 0;
  return Math.min(limit.width / board.width, limit.height / board.height);
}

function imageSources(layers: readonly ArtworkPersistedLayer[]): string[] {
  return layers.flatMap((layer) => {
    if (isArtworkObjectLayer(layer)) return imageSources(layer.layers);
    const { src } = layer as { src?: unknown };
    return typeof src === 'string' && src ? [src] : [];
  });
}

const asRenderContext = (ctx: CanvasRenderingContext2D): RenderContext2D => ctx;

function createLayer(width: number, height: number): RenderLayer {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D context');
  return { context: asRenderContext(context), image: canvas };
}

/**
 * `layout` baked (`bakeLayout`) and painted (`paintPlacedSpec`) on a canvas that fits `limit`
 * pixels, its aspect kept: the board as the render server prints it, for a mockup slot.
 * Images are loaded first so the baker knows the size of sources saved without one.
 */
export async function renderArtworkTexture(
  layout: ArtworkLayoutItem,
  limit: { width: number; height: number },
): Promise<ArtworkTexture> {
  // Runtime plugin layers draw files only by URLs the editor holds (`runtimeAssetUrl`).
  const pluginImages = rememberRuntimeAssetUrlsIn(layout.layers ?? []);
  await Promise.all(
    [...imageSources(layout.layers ?? []), ...pluginImages].map((src) =>
      loadImage(sessionSourceUrl(src)).catch(() => null),
    ),
  );
  const services: BakeServices = {
    ...editorStarMapServices,
    imageSize: (src) => imageSizeOf(getCachedImage(sessionSourceUrl(src))),
    assetUrl: runtimeAssetUrl,
  };
  const { spec, omitted, assetSources } = await bakeLayout(artworkLayerSet, layout, services);
  // A session-only source (a buyer upload in the campaign preview) was baked under its
  // alias (`sessionSourceAlias`): load the real URL.
  const assets = await loadRenderSpecAssets(
    spec,
    Object.fromEntries(
      Object.entries(assetSources).map(([key, url]) => [key, sessionSourceUrl(url)]),
    ),
  );
  const scale = artworkTextureScale(spec.board, limit);
  const placed = placeOnBoard(spec, { dpi: TEXTURE_DPI, scale });
  const canvas = document.createElement('canvas');
  canvas.width = placed.pixelSize.width;
  canvas.height = placed.pixelSize.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D context');
  const { missingAssets } = paintPlacedSpec(asRenderContext(context), placed, {
    assets: { image: (key) => assets.get(key) ?? null },
    createLayer,
  });
  return { canvas, scale, omitted, missingAssets };
}
