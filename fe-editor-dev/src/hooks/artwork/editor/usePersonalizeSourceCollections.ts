'use client';

import { useDeferredValue, useMemo } from 'react';
import {
  useLibraryCollectionItems,
  type ChooserAssetType,
} from '@/hooks/artwork/editor/useLibraryAssetItems';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { CollectionRecord } from '@/types/library.types';

const SOURCE_COLLECTIONS_LIMIT = 50;
const EMPTY_COLLECTIONS: CollectionRecord[] = [];
const EMPTY_IDS: number[] = [];

export function usePersonalizeSourceCollections(
  assetType: ChooserAssetType,
  libraryId: number | null,
): {
  collections: CollectionRecord[];
  isLoading: boolean;
  isError: boolean;
} {
  const list = useCollectionList({
    libraryId: libraryId ?? 0,
    limit: SOURCE_COLLECTIONS_LIMIT,
    enabled: libraryId !== null,
  });
  const inspectsItems = assetType === 'color';
  const collectionIds = useMemo(
    () => (inspectsItems ? list.collections.map((collection) => collection.id) : EMPTY_IDS),
    [inspectsItems, list.collections],
  );
  const items = useLibraryCollectionItems({
    assetType,
    libraryId: inspectsItems ? libraryId : null,
    collectionIds,
  });
  const isCameraAnimating = useArtworkEditorStore((s) => s.isCameraAnimating);
  // Only colour collections are filtered by their items: `byCollection` is a new map every
  // render, so the other types must not depend on it or the list changes every render.
  const byCollection = inspectsItems ? items.byCollection : null;
  const collections = useMemo(
    () =>
      list.collections.filter((collection) =>
        byCollection
          ? (byCollection.get(collection.id)?.items.length ?? 0) > 0
          : collection.itemsCount > 0,
      ),
    [list.collections, byCollection],
  );
  // Hidden during the Personalize camera animation, then revealed at low
  // priority: the reveal renders in the background (interruptible) instead of
  // landing in the same frame the buyer preview stage mounts.
  const shown = isCameraAnimating ? EMPTY_COLLECTIONS : collections;
  const deferred = useDeferredValue(shown, EMPTY_COLLECTIONS);
  // Loading until the list is first revealed. A later re-render also lags one render behind
  // (`deferred !== shown`), but shows the same list, so it must not flash the skeleton.
  const isRevealPending = deferred === EMPTY_COLLECTIONS && shown.length > 0;
  return {
    collections: deferred,
    isLoading:
      libraryId !== null &&
      (list.isLoading || items.isLoading || isCameraAnimating || isRevealPending),
    isError: libraryId !== null && (list.isError || items.isError),
  };
}
