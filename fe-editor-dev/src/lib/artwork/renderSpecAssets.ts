import type { RenderAssetKey, RenderSpec } from '@makeit-pod/core/renderSpec/schema/spec';
import { loadRenderAssetImage } from '@/lib/artwork/renderAssetImages';

/**
 * Loads every asset of a spec in the browser from the URLs its bake reported
 * (`BakeResult.assetSources`), SVGs normalised and recoloured as asked. Assets without a
 * known URL, or that fail to load, are left out and reported missing by the painter.
 */
export async function loadRenderSpecAssets(
  spec: RenderSpec,
  sources: Record<RenderAssetKey, string>,
): Promise<Map<RenderAssetKey, HTMLImageElement>> {
  const images = new Map<RenderAssetKey, HTMLImageElement>();
  await Promise.all(
    Object.entries(spec.assets).map(async ([key, asset]) => {
      const url = sources[key];
      if (!url) return;
      const image = await loadRenderAssetImage(url, asset);
      if (image) images.set(key, image);
    }),
  );
  return images;
}
