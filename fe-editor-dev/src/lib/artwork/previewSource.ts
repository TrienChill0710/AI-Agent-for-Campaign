import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import {
  type ArtworkVectorLayer,
  isArtworkVectorLayer,
} from '@makeit-pod/core/artwork/layers/vector/schema';
import { inspectImageSource } from '@/lib/artwork/imageSource';
import { inspectVectorSource } from '@/lib/artwork/vectorSource';

type SourceSize = { width: number; height: number };

export async function measurePreviewSource(
  isVector: boolean,
  src: string,
): Promise<SourceSize | null> {
  return isVector ? ((await inspectVectorSource(src))?.size ?? null) : inspectImageSource(src);
}

/**
 * The layer drawing `src` (the buyer's pick or upload) instead of its own file. The stored
 * file ids go too, as core's personalization drops them: the baker draws an id ahead of `src`.
 */
export function withPreviewSource<Layer extends ArtworkImageLayer | ArtworkVectorLayer>(
  layer: Layer,
  src: string | undefined,
  size: SourceSize | null,
): Layer {
  const { assetId: _assetId, artworkAssetId: _artworkAssetId, ...withoutIds } = layer;
  if (isArtworkVectorLayer(layer)) {
    const natural = size ?? { width: layer.width, height: layer.height };
    return {
      ...withoutIds,
      src,
      naturalWidth: natural.width,
      naturalHeight: natural.height,
    } as Layer;
  }
  const { naturalWidth: _width, naturalHeight: _height, ...rest } = withoutIds;
  return {
    ...rest,
    src,
    ...(size ? { naturalWidth: size.width, naturalHeight: size.height } : {}),
  } as Layer;
}
