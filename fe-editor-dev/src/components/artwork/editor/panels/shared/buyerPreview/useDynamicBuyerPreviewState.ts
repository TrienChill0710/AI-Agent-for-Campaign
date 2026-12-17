'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useCollectionChoiceList,
  type ChooserAssetType,
  type LibraryAssetChoice,
} from '@/hooks/artwork/editor/useLibraryAssetItems';
import { usePersonalizeSourceCollections } from '@/hooks/artwork/editor/usePersonalizeSourceCollections';
import {
  readConfigIdList,
  resolveAssetLibraryId,
  resolveColorLibraryId,
} from '@makeit-pod/core/personalization/library';
import {
  type ArtworkVectorLayer,
  isArtworkVectorLayer,
} from '@makeit-pod/core/artwork/layers/vector/schema';
import type {
  ArtworkLayoutItem,
  ArtworkPersistedLayer,
} from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { createLatestTokens } from '@/lib/artwork/latestTokens';
import { measurePreviewSource, withPreviewSource } from '@/lib/artwork/previewSource';
import { resolvePreviewLayers } from './resolvePreviewLayers';
import { useBuyerPreviewColors } from './useBuyerPreviewColors';

type PickedItem = {
  collectionId: number;
  item: LibraryAssetChoice;
  /** The item file's size, measured when it is picked. */
  size: { width: number; height: number } | null;
};

const claimLatestPick = createLatestTokens();

export function useVectorColorPreview(
  layer: ArtworkImageLayer | ArtworkVectorLayer,
  allowKey = 'allowAdjustColor',
) {
  const config = layer.config;
  const isVector = isArtworkVectorLayer(layer);
  const enabled =
    isVector &&
    layer.colorMode === 'single' &&
    config?.allowUpload !== false &&
    config?.[allowKey] === true;
  const colorLibraryId = resolveColorLibraryId(config);
  const colorCollectionIds = useMemo(
    () => (enabled ? readConfigIdList(config, 'colorCollections') : []),
    [config, enabled],
  );
  const colors = useBuyerPreviewColors(enabled ? colorLibraryId : null, colorCollectionIds);
  const [chosenColor, setPickedColor] = useState<string | null>(null);
  const pickedColor = chosenColor !== null && colors.includes(chosenColor) ? chosenColor : null;

  const applyColor = useCallback(
    <T extends ArtworkImageLayer | ArtworkVectorLayer>(target: T): T => {
      if (!isVector || !pickedColor) return target;
      return { ...target, colorMode: 'single', fill: { hex: pickedColor, alpha: 100 } };
    },
    [isVector, pickedColor],
  );

  return { enabled, colors, pickedColor, setPickedColor, applyColor };
}

export function useDynamicBuyerPreviewState(
  layout: ArtworkLayoutItem,
  layer: ArtworkImageLayer | ArtworkVectorLayer,
  assetType: Exclude<ChooserAssetType, 'color'>,
) {
  const config = layer.config;
  const allowUpload = config?.allowUpload !== false;
  const libraryId = allowUpload ? resolveAssetLibraryId(config) : null;
  const selectedIds = useMemo(
    () => (allowUpload ? readConfigIdList(config, 'selectedCollections') : []),
    [allowUpload, config],
  );
  const { collections, isLoading: isLoadingSources } = usePersonalizeSourceCollections(
    assetType,
    libraryId,
  );
  const sources = useMemo(
    () => collections.filter((collection) => selectedIds.includes(collection.id)),
    [collections, selectedIds],
  );

  const [activeCollectionId, setActiveCollectionId] = useState<number | null>(null);
  const activeCollection =
    sources.find((collection) => collection.id === activeCollectionId) ?? sources[0] ?? null;

  const { items, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useCollectionChoiceList({
      assetType,
      libraryId,
      collectionId: activeCollection?.id ?? null,
    });

  const [picked, setPicked] = useState<PickedItem | null>(null);
  const isVector = isArtworkVectorLayer(layer);
  const layerId = layer.id;
  const pickItem = useCallback(
    async (item: LibraryAssetChoice) => {
      if (!activeCollection) return;
      const collectionId = activeCollection.id;
      // The latest pick wins while their files are measured.
      const ticket = claimLatestPick(layerId);
      const size = await measurePreviewSource(isVector, item.src);
      if (ticket.isLatest()) setPicked({ collectionId, item, size });
      ticket.finish();
    },
    [activeCollection, isVector, layerId],
  );
  const activePick = picked?.collectionId === activeCollection?.id ? picked : null;
  const activePickId = activePick?.item.id;
  useEffect(() => {
    if (activePickId !== undefined || items.length === 0) return;
    void pickItem(items[0]);
  }, [activePickId, items, pickItem]);

  const color = useVectorColorPreview(layer);

  const previewLayers = useMemo<ArtworkPersistedLayer[]>(() => {
    let next: ArtworkImageLayer | ArtworkVectorLayer = layer;
    if (activePick) {
      next = withPreviewSource(next, activePick.item.src, activePick.size);
      if (isArtworkVectorLayer(next)) {
        next = { ...next, isMonochrome: activePick.item.isMonochrome === true };
      }
    }
    return resolvePreviewLayers(layout, color.applyColor(next));
  }, [layout, layer, activePick, color.applyColor]);

  return {
    sources,
    isLoadingSources,
    activeCollection,
    setActiveCollectionId,
    items,
    isLoadingItems: isLoading && items.length === 0,
    activePickId,
    pickItem,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    color,
    previewLayers,
  };
}
