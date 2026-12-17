'use client';

import { useMemo } from 'react';
import type { AssetCollectionItem } from '@/components/assets/AssetCollectionCard';
import type { AssetFolderItem } from '@/components/assets/AssetFolderCard';
import type { AssetItem } from '@/components/assets/AssetItemCard';
import { useCollection } from '@/hooks/collection/useCollection';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useLibrary } from '@/hooks/library/useLibrary';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import { useVectorList } from '@/hooks/vector/useVectorList';
import { useLibrarySearch } from '@/hooks/library/useLibrarySearch';
import type { VectorRecord } from '@/types/element.types';
import type { AssetFolderTreeMatches } from '@/utils/assetSearch.util';
import { withCount } from '@/utils/assetSearch.util';
import { mediaUrls } from '@/utils/libraryAsset.util';

const NOUN = 'vector';

const vectorImageUrl = (vector: VectorRecord) =>
  vector.thumbnailMedia?.fileUrl ?? vector.media.fileUrl;

export function useVectorLibraries() {
  const { libraries, isLoading } = useLibraryList({ type: 'vector', limit: 50 });

  const items = useMemo<AssetFolderItem[]>(
    () =>
      libraries.map((library) => ({
        id: library.id,
        name: library.name,
        countLabel: withCount(library.collectionsCount, 'collection'),
        previews: mediaUrls(library.previewItems),
      })),
    [libraries],
  );

  return { items, isLoading };
}

export function useVectorCollections(libraryId: number) {
  const enabled = Number.isFinite(libraryId) && libraryId > 0;
  const { library } = useLibrary(enabled ? libraryId : '');
  const { collections, isLoading } = useCollectionList({ libraryId, enabled });

  const items = useMemo<AssetCollectionItem[]>(
    () =>
      collections.map((collection) => ({
        id: collection.id,
        name: collection.name,
        countLabel: withCount(collection.itemsCount, NOUN),
        previews: mediaUrls(collection.previewItems),
      })),
    [collections],
  );

  return { items, folderName: library?.name ?? 'Library', isLoading };
}

export function useVectorItems(libraryId: number, collectionId: number) {
  const enabled = libraryId > 0 && collectionId > 0;
  const { collection } = useCollection(libraryId, collectionId, { enabled });
  const { vectors, isLoading } = useVectorList({ libraryId, collectionId });

  const items = useMemo<AssetItem[]>(
    () =>
      vectors.map((vector) => ({
        id: vector.id,
        name: vector.name,
        imageUrl: vectorImageUrl(vector),
      })),
    [vectors],
  );

  return { items, collectionName: collection?.name ?? 'Collection', isLoading };
}

/** One endpoint answers the whole tree, so the dropdown needs a single read. */
export function useVectorTreeSearch(
  query: string,
): AssetFolderTreeMatches<AssetFolderItem, AssetCollectionItem, AssetItem> {
  const { matches } = useLibrarySearch('vector', query);

  return useMemo(
    () => ({
      folders: matches.libraries.map((library) => ({
        folder: {
          id: library.id,
          name: library.name,
          previews: mediaUrls(library.previewItems),
        },
        collectionCount: library.collectionsCount,
        itemCount: library.itemsCount,
      })),
      collections: matches.collections.map((collection) => ({
        collection: {
          id: collection.id,
          name: collection.name,
          countLabel: withCount(collection.itemsCount, NOUN),
          previews: mediaUrls(collection.previewItems),
        },
        folderId: collection.libraryId,
      })),
      items: matches.items.map((item) => ({
        item: {
          id: item.id,
          name: item.name,
          imageUrl: item.media?.fileUrl ?? item.thumbnailMedia?.fileUrl,
        },
        folderId: item.libraryId,
        collectionId: item.collectionId,
        collectionName: item.collectionName,
      })),
    }),
    [matches],
  );
}
