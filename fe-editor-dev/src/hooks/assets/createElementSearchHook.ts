'use client';

import { useMemo } from 'react';
import { useCollectionSearch } from '@/hooks/collection/useCollectionSearch';
import { useLibrarySearch } from '@/hooks/library/useLibrarySearch';
import type {
  ElementAssetHooksOptions,
  ElementRecordLike,
} from '@/interfaces/elementAsset.interface';
import type { FolderTreeAsset } from '@/interfaces/folderTreeAsset.interface';
import type { AssetType, MediaRecord } from '@/types/library.types';
import { withCount } from '@/utils/assetSearch.util';
import { mediaUrls } from '@/utils/libraryAsset.util';

interface CollectionMatchSource {
  id: number;
  name: string;
  itemsCount: number;
  previewItems?: MediaRecord[] | null;
  libraryId: number;
}

interface ItemMatchSource {
  id: number;
  name: string;
  media?: MediaRecord | null;
  thumbnailMedia?: MediaRecord | null;
  libraryId: number;
  collectionId: number;
  collectionName?: string;
}

const toItemMatch = (item: ItemMatchSource, fit?: 'contain' | 'cover') => ({
  item: {
    id: item.id,
    name: item.name,
    imageUrl: item.media?.fileUrl ?? undefined,
    fit,
  },
  folderId: item.libraryId,
  collectionId: item.collectionId,
  collectionName: item.collectionName,
});

/**
 * All three scopes run, but only the one matching the current depth is enabled,
 * so the dropdown lists exactly the groups that level can reach.
 */
export function createElementSearchHook<TRecord extends ElementRecordLike>(
  type: AssetType,
  useSearchItems: ElementAssetHooksOptions<TRecord>['useSearchItems'],
  fit?: 'contain' | 'cover',
): FolderTreeAsset['useSearch'] {
  const toCollectionMatch = (collection: CollectionMatchSource) => ({
    collection: {
      id: collection.id,
      name: collection.name,
      countLabel: withCount(collection.itemsCount, type),
      previews: mediaUrls(collection.previewItems),
      fit,
    },
    folderId: collection.libraryId,
  });

  return (query, scope) => {
    const libraryId = scope?.libraryId;
    const collectionId = scope?.collectionId;
    const inCollection = Boolean(libraryId && collectionId);
    const inLibrary = Boolean(libraryId) && !inCollection;

    const tree = useLibrarySearch(type, libraryId ? '' : query);
    const library = useCollectionSearch(libraryId ?? 0, inLibrary ? query : '');
    const items = useSearchItems(libraryId ?? 0, collectionId ?? 0, inCollection ? query : '');

    return useMemo(() => {
      if (inCollection) {
        return {
          isLoading: items.isLoading,
          isError: items.isError,
          folders: [],
          collections: [],
          items: items.items.map((item) =>
            toItemMatch(
              { ...item, libraryId: Number(libraryId), collectionId: Number(collectionId) },
              fit,
            ),
          ),
        };
      }

      if (inLibrary) {
        return {
          isLoading: library.isLoading,
          isError: library.isError,
          folders: [],
          collections: library.matches.collections.map(toCollectionMatch),
          items: library.matches.items.map((item) => toItemMatch(item, fit)),
        };
      }

      return {
        isLoading: tree.isLoading,
        isError: tree.isError,
        folders: tree.matches.libraries.map((entry) => ({
          folder: {
            id: entry.id,
            name: entry.name,
            previews: mediaUrls(entry.previewItems),
            fit,
          },
          collectionCount: entry.collectionsCount,
          itemCount: entry.itemsCount,
        })),
        collections: tree.matches.collections.map(toCollectionMatch),
        items: tree.matches.items.map((item) => toItemMatch(item, fit)),
      };
    }, [
      inCollection,
      inLibrary,
      tree.matches,
      tree.isLoading,
      tree.isError,
      library.matches,
      library.isLoading,
      library.isError,
      items.items,
      items.isLoading,
      items.isError,
      libraryId,
      collectionId,
    ]);
  };
}
