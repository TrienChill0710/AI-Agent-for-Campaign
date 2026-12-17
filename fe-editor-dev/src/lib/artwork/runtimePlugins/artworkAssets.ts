import type { ArtworkRuntimePluginLayer } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import { runtimePluginIdOf } from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import { fieldsWithRole } from '@makeit-pod/core/artwork/plugin/runtime/propsSchema';
import { listArtworkAssets } from '@/lib/artwork/assets/listArtworkAssets';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { isArtworkAssetUrlKnown, rememberArtworkAssetUrl } from './assetUrls';
import { loadedRuntimePlugin } from './registry';

/** The upload types a plugin's `artworkAsset` field may name (the artwork's image uploads). */
const IMAGE_ASSET_TYPES = ['pattern', 'vector', 'shape'] as const;

/** The upload ids `layers`' runtime plugin layers use (`x-makeit: artworkAsset`), any depth. */
function usedUploads(layers: readonly unknown[], out: Set<number>, depth = 0): void {
  if (depth > 32) return;
  for (const layer of layers) {
    const children = (layer as { layers?: unknown }).layers;
    if (Array.isArray(children)) {
      usedUploads(children, out, depth + 1);
      continue;
    }
    const definition = artworkLayerSet.forLayer(layer);
    if (!definition || runtimePluginIdOf(definition.kind) === undefined) continue;
    const runtimeLayer = layer as ArtworkRuntimePluginLayer;
    const schema = loadedRuntimePlugin(runtimeLayer.plugin)?.manifest.propsSchema;
    if (!schema) continue;
    for (const { value } of fieldsWithRole(schema, runtimeLayer.props, 'artworkAsset')) {
      if (typeof value === 'number' && value > 0) out.add(value);
    }
  }
}

/**
 * Learns the URLs of the artwork's uploads when its runtime plugin layers use one the
 * editor does not know yet (`runtimeAssetUrl` draws an upload only by a known URL), so the
 * layers draw them without the panel being opened. Never throws.
 */
export async function prefetchRuntimeArtworkAssets(
  artworkId: number,
  document: { pages: readonly { layoutItems: readonly { layers?: unknown }[] }[] } | null,
): Promise<void> {
  if (!document) return;
  const used = new Set<number>();
  for (const page of document.pages) {
    for (const layout of page.layoutItems) {
      if (Array.isArray(layout.layers)) usedUploads(layout.layers, used);
    }
  }
  if ([...used].every(isArtworkAssetUrlKnown)) return;
  try {
    const lists = await Promise.all(
      IMAGE_ASSET_TYPES.map((type) => listArtworkAssets(artworkId, type)),
    );
    for (const asset of lists.flat()) rememberArtworkAssetUrl(asset.id, asset.media.fileUrl);
  } catch {
    // Without the list those layers draw without their uploads, as before.
  }
}
