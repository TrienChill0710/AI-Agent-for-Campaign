import { ArtworkObject } from '@/lib/api/sdk.gen';
import { toCoreLayerResponse } from '@/lib/artwork/core-dto-word-search-shim';
import type { CreateArtworkObjectResponseDto } from '@/lib/api/types.gen';
import {
  layerResponseToEditorLayer,
  objectLayersToCreateDto,
} from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import { normalizeLayersToOrigin } from '@makeit-pod/core/artwork/commands/artworkObjectSource';
import {
  artworkTextWarps,
  artworkLayerSet,
  isSelectableArtworkLayer,
} from '@/lib/artwork/layerSet';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { editorTextMeasurements } from '@/lib/artwork/textMeasurements';
import { liftLayerPersonalization } from '@/lib/artwork/layerPersonalizationDtoMapping';
import { uploadThumbnailDataUrl } from '@/lib/artwork/thumbnailUpload';
import { toMediaPaths } from '@makeit-pod/core/shared/mediaPath';

export interface CreateArtworkObjectRemoteParams {
  name: string;
  artworkId: number;
  /** Object layers in object-local coordinates. */
  layers: readonly ArtworkPersistedLayer[];
  /** Konva capture of the selection; uploaded to get the thumbnail key. */
  thumbnailDataUrl?: string;
}

/** Uploads the object thumbnail and returns its object key. Throws on failure. */
export const uploadArtworkObjectThumbnail = (dataUrl: string): Promise<string> =>
  uploadThumbnailDataUrl(dataUrl, 'object-thumbnail');

/**
 * Creates a reusable object on the backend: uploads the thumbnail first (when
 * captured), then calls `POST /api/artwork-object/create` with a `layers`
 * snapshot so unsaved canvas layers work without a prior artwork save.
 */
export async function createArtworkObjectRemote({
  name,
  artworkId,
  layers,
  thumbnailDataUrl,
}: CreateArtworkObjectRemoteParams): Promise<CreateArtworkObjectResponseDto> {
  const thumbnail = thumbnailDataUrl
    ? await uploadArtworkObjectThumbnail(thumbnailDataUrl)
    : undefined;
  const { data } = await ArtworkObject.artworkObjectControllerCreate({
    body: {
      name,
      artworkId,
      layers: toMediaPaths(
        liftLayerPersonalization(objectLayersToCreateDto(artworkLayerSet, layers)),
      ),
      thumbnail,
    },
    throwOnError: true,
  });
  return data.data;
}

export interface PlacedArtworkObjectLayers {
  /** Editor layers in object-local coordinates (top-left at 0,0). */
  layers: SelectableArtworkLayer[];
  width: number;
  height: number;
}

/**
 * Asks the backend for an object's layers (`persist: false`: nothing is written
 * to the layout, the editor adds them and the next save persists them). The
 * response has no object size, so it is derived from the layers' bounds.
 */
export async function placeArtworkObjectRemote(params: {
  objectId: number;
  artworkId: number;
  layoutId: number;
}): Promise<PlacedArtworkObjectLayers> {
  const { data } = await ArtworkObject.artworkObjectControllerPlace({
    path: { id: params.objectId },
    body: {
      artworkId: params.artworkId,
      layoutId: params.layoutId,
      offsetX: 0,
      offsetY: 0,
      persist: false,
    },
    throwOnError: true,
  });
  const layers = data.data.layers
    .map((layer) => layerResponseToEditorLayer(artworkLayerSet, toCoreLayerResponse(layer)))
    .filter((layer): layer is SelectableArtworkLayer => isSelectableArtworkLayer(layer));
  if (layers.length === 0) return { layers, width: 1, height: 1 };

  // Same framing `useArtworkCreateObject` used for the object (rotation-aware).
  const {
    layers: shifted,
    width,
    height,
  } = normalizeLayersToOrigin(artworkTextWarps, editorTextMeasurements, layers);
  return { layers: shifted, width, height };
}
