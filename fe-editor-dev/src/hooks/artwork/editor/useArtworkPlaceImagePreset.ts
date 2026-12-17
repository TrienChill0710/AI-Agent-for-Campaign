'use client';

import type React from 'react';
import { toLibraryConfig } from '@makeit-pod/core/personalization/library';
import { applyImageAssetToLayer, type ImageAssetSource } from '@/lib/artwork/assignChooserAsset';
import { inspectImageSource } from '@/lib/artwork/imageSource';
import { computeInsertionPlacement } from '@makeit-pod/core/artwork/insertion/insertionSizing';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  type ArtworkImageLayer,
  isDynamicImageLayer,
} from '@makeit-pod/core/artwork/layers/image/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  useArtworkPlaceAssetPreset,
  type AssetInsertParams,
  type AssetPresetDragStore,
  type DropSmartGuides,
} from '@/hooks/artwork/editor/useArtworkPlaceAssetPreset';

export type { DropSmartGuides };

export type ImagePresetDragItem = ImageAssetSource;

export type ImagePresetDragStore = AssetPresetDragStore<ImagePresetDragItem>;

type UseArtworkPlaceImagePresetParams = {
  viewportRef: React.RefObject<HTMLElement | null>;
  safeLayoutItems: ArtworkLayoutItem[];
  smartGuides: DropSmartGuides;
  resolveInsertTargetBoard: () => ArtworkLayoutItem | null;
};

const applyImage = (boardId: string, layer: ArtworkImageLayer, item: ImagePresetDragItem) =>
  applyImageAssetToLayer(boardId, layer, item);

async function insertImage({
  board,
  viewport,
  camera,
  item,
  dropPoint,
  snapPlacement,
}: AssetInsertParams<ImagePresetDragItem>): Promise<void> {
  const intrinsic = await inspectImageSource(item.src);
  const placement = snapPlacement(
    computeInsertionPlacement({ board, viewport, camera, intrinsic, kind: 'image', dropPoint }),
  );
  const store = useArtworkEditorStore.getState();
  const layerId = store.addImageLayer(
    board.id,
    placement.x,
    placement.y,
    item.src,
    {
      name: item.name,
      dynamic: true,
      allowUpload: true,
      customDynamicImage: true,
      library: toLibraryConfig(item),
    },
    placement.width,
    placement.height,
    {
      assetId: item.id,
      ...(intrinsic ? { naturalWidth: intrinsic.width, naturalHeight: intrinsic.height } : {}),
    },
  );
  if (layerId) store.commitCanvas();
}

export function useArtworkPlaceImagePreset(params: UseArtworkPlaceImagePresetParams) {
  const { dragStore, handlePointerDown } = useArtworkPlaceAssetPreset({
    ...params,
    kind: 'image',
    matchesDropLayer: isDynamicImageLayer,
    applyToLayer: applyImage,
    insertLayer: insertImage,
  });
  return { dragStore, handleImagePointerDown: handlePointerDown };
}
