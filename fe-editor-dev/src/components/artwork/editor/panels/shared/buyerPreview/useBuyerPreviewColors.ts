'use client';

import { useMemo } from 'react';
import { useLibraryCollectionItems } from '@/hooks/artwork/editor/useLibraryAssetItems';

const EMPTY_IDS: number[] = [];

export function useBuyerPreviewColors(
  libraryId: number | null,
  collectionIds: number[] = EMPTY_IDS,
): string[] {
  const { byCollection } = useLibraryCollectionItems({
    assetType: 'color',
    libraryId,
    collectionIds,
  });

  return useMemo(() => {
    const seen = new Set<string>();
    const colors: string[] = [];
    for (const collectionId of collectionIds) {
      for (const item of byCollection.get(collectionId)?.items ?? []) {
        const hex = item.fill?.hex;
        if (!hex || seen.has(hex)) continue;
        seen.add(hex);
        colors.push(hex);
      }
    }
    return colors;
  }, [byCollection, collectionIds]);
}
