import { useMemo } from 'react';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useLibraryCollectionItems } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import { fromLibraryChoice, type QrcodeIconChoice } from './qrcodeIconChoice';

const PREVIEW_COLLECTIONS = 2;
const PREVIEW_ITEMS = 6;

/**
 * A few vectors for the picker's "All icons" preview: the first collections of the shop's
 * first vector library. Queries run only while the picker is open.
 */
export function useQrcodeIconLibraryPreview(enabled: boolean) {
  const { libraries, isLoading: isLoadingLibraries } = useLibraryList({
    type: 'vector',
    limit: 1,
    enabled,
  });
  const libraryId = libraries[0]?.id ?? null;
  const { collections } = useCollectionList({
    libraryId: libraryId ?? 0,
    limit: PREVIEW_COLLECTIONS,
    enabled: enabled && libraryId !== null,
  });
  const collectionIds = useMemo(
    () => collections.slice(0, PREVIEW_COLLECTIONS).map((collection) => collection.id),
    [collections],
  );
  const { byCollection, isLoading } = useLibraryCollectionItems({
    assetType: 'vector',
    libraryId,
    collectionIds,
  });

  const items = useMemo<QrcodeIconChoice[]>(
    () =>
      collectionIds
        .flatMap((id) => byCollection.get(id)?.items ?? [])
        .slice(0, PREVIEW_ITEMS)
        .map(fromLibraryChoice),
    [collectionIds, byCollection],
  );

  return { items, isLoading: isLoadingLibraries || isLoading };
}
