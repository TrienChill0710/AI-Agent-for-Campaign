'use client';

import type React from 'react';
import { applyVectorAssetToLayer } from '@/lib/artwork/assignChooserAsset';
import { isDynamicVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import { insertVectorLayer, type VectorPresetDragItem } from '@/lib/artwork/vectorInsertion';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import {
  useArtworkPlaceAssetPreset,
  type AssetInsertParams,
  type AssetPresetDragStore,
  type DropSmartGuides,
} from '@/hooks/artwork/editor/useArtworkPlaceAssetPreset';

export type { VectorPresetDragItem };

export type VectorPresetDragStore = AssetPresetDragStore<VectorPresetDragItem>;

type UseArtworkPlaceVectorPresetParams = {
  viewportRef: React.RefObject<HTMLElement | null>;
  safeLayoutItems: ArtworkLayoutItem[];
  smartGuides: DropSmartGuides;
  resolveInsertTargetBoard: () => ArtworkLayoutItem | null;
};

async function insertVector({
  board,
  viewport,
  camera,
  item,
  dropPoint,
  snapPlacement,
}: AssetInsertParams<VectorPresetDragItem>): Promise<void> {
  await insertVectorLayer({
    board,
    viewport,
    camera,
    src: item.src,
    assetId: item.id,
    kind: 'dynamic-vector',
    name: item.name,
    library: item,
    isMonochrome: item.isMonochrome,
    dropPoint,
    snapPlacement,
  });
}

export function useArtworkPlaceVectorPreset(params: UseArtworkPlaceVectorPresetParams) {
  const { dragStore, handlePointerDown } = useArtworkPlaceAssetPreset({
    ...params,
    kind: 'vector',
    matchesDropLayer: isDynamicVectorLayer,
    applyToLayer: applyVectorAssetToLayer,
    insertLayer: insertVector,
  });
  return { dragStore, handleVectorPointerDown: handlePointerDown };
}
