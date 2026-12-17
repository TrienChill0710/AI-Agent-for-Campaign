'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { AssetCollectionItem } from '@/components/assets/AssetCollectionCard';
import type { AssetFolderItem } from '@/components/assets/AssetFolderCard';
import toast from '@/components/system/Toast/Toast';
import { assetPageLimit, ELEMENTS_PAGE_LIMIT } from '@/constants/assets.constant';
import { createElementItemsHook } from '@/hooks/assets/createElementItemsHook';
import { createElementSearchHook } from '@/hooks/assets/createElementSearchHook';
import {
  type BulkUploadAssetType,
  type UploadedAssetFile,
  useAssetUpload,
} from '@/hooks/assets/useAssetUpload';
import { refreshListOnly } from '@/hooks/collection/invalidateCollectionSurfaces';
import { refreshItemList } from '@/hooks/assets/patchItemInLists';
import { useCollectionList } from '@/hooks/collection/useCollectionList';
import { useCreateCollection } from '@/hooks/collection/useCreateCollection';
import { useLibrary } from '@/hooks/library/useLibrary';
import { useLibraryList } from '@/hooks/library/useLibraryList';
import type {
  ElementAssetHooks,
  ElementAssetHooksOptions,
  ElementRecordLike,
} from '@/interfaces/elementAsset.interface';
import type { FolderTreeAsset } from '@/interfaces/folderTreeAsset.interface';
import type { CollectionRecord, LibraryRecord } from '@/types/library.types';
import { apiErrorMessage } from '@/utils/apiError.util';
import { withCount } from '@/utils/assetSearch.util';
import { mediaUrls } from '@/utils/libraryAsset.util';
import { cropFromRecord } from '@/utils/thumbnailFields.util';
import { groupUploadsByFolder, NEW_COLLECTION_NAME } from '@/utils/clipart.util';

const ITEM_KEY: Record<string, string> = { vector: 'vectors', pattern: 'patterns', font: 'fonts' };

const withoutExtension = (name: string) => name.replace(/\.[^./]+$/, '') || name;

export function createElementAssetHooks<TRecord extends ElementRecordLike>({
  type,
  fit,
  thumbnailUpdatedMessage,
  useRecords,
  useUpdate,
  useDelete,
  useCreate,
  createItems,
  useSearchItems,
}: ElementAssetHooksOptions<TRecord>): ElementAssetHooks {
  const toFolderItem = (library: LibraryRecord): AssetFolderItem => ({
    id: library.id,
    name: library.name,
    countLabel: withCount(library.collectionsCount, 'collection'),
    previews: mediaUrls(library.previewItems),
    fit,
  });

  const toCollectionItem = (collection: CollectionRecord): AssetCollectionItem => ({
    id: collection.id,
    name: collection.name,
    countLabel: withCount(collection.itemsCount, type),
    itemCount: collection.itemsCount,
    previews: mediaUrls(collection.previewItems),
    thumbnail: collection.thumbnailMedia?.fileUrl,
    thumbnailCrop: cropFromRecord(collection),
    tags: collection.tags,
    createdAt: collection.createdAt,
    updatedAt: collection.updatedAt,
    fit,
  });

  const useLibraries: FolderTreeAsset['useLibraries'] = (
    order,
    limit = assetPageLimit,
    enabled = true,
  ) => {
    const { libraries, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } = useLibraryList(
      { type, limit, enabled, ...order },
    );
    const items = useMemo(() => libraries.map(toFolderItem), [libraries]);

    return { items, isLoading, paging: { hasNextPage, isFetchingNextPage, fetchNextPage } };
  };

  const useCollections: FolderTreeAsset['useCollections'] = (
    libraryId,
    order,
    limit = assetPageLimit,
    enabled = true,
  ) => {
    const { library } = useLibrary(libraryId);
    const { collections, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
      useCollectionList({
        libraryId,
        limit,
        enabled,
        ...order,
      });
    const items = useMemo(() => collections.map(toCollectionItem), [collections]);

    return {
      items,
      folderName: library?.name ?? 'Library',
      isLoading,
      paging: { hasNextPage, isFetchingNextPage, fetchNextPage },
    };
  };

  const useUpload: FolderTreeAsset['useUpload'] = (libraryId, collectionId) => {
    const queryClient = useQueryClient();
    const createCollection = useCreateCollection({ libraryId });

    const onUploaded = async (files: UploadedAssetFile[], dropTargetId?: number) => {
      if (!files.length) return;

      const into = dropTargetId ?? collectionId;
      const toItems = (group: UploadedAssetFile[]) =>
        group.map((file) => ({
          name: withoutExtension(file.originalName || file.fileName),
          mediaId: file.id,
        }));
      const placed = new Map<number, number>();
      const place = async (target: number, group: UploadedAssetFile[]) => {
        await createItems(libraryId, target, toItems(group));
        for (const file of group) placed.set(file.id, target);
      };
      try {
        if (into !== undefined) {
          await place(into, files);
        } else {
          for (const group of groupUploadsByFolder(files)) {
            const created = await createCollection.mutateAsync(
              group.name ? { name: group.name } : {},
            );
            await place(created.id, group.files);
          }
        }
        if (into !== undefined) refreshItemList(queryClient, ITEM_KEY[type], into);
        // On the library screen the collection list is the one on view.
        refreshListOnly(queryClient, collectionId === undefined ? 'collections' : undefined);
      } catch (error) {
        toast.danger(apiErrorMessage(error, 'Upload failed. Please try again.'));
      }
      return placed;
    };

    return useAssetUpload({
      type: type as BulkUploadAssetType,
      onUploaded,
      newCollectionName: collectionId === undefined ? NEW_COLLECTION_NAME : undefined,
    });
  };

  const useCollectionElements: FolderTreeAsset['useCollectionElements'] = (
    libraryId,
    collectionId,
  ) => {
    const { items } = useRecords({
      libraryId,
      collectionId: collectionId ?? 0,
      limit: ELEMENTS_PAGE_LIMIT,
      enabled: Boolean(collectionId),
    });

    return useMemo(
      () =>
        items.map((record) => ({
          id: record.id,
          name: record.name,
          thumbnail: record.media?.fileUrl,
        })),
      [items],
    );
  };

  return {
    fit,
    useLibraries,
    useCollections,
    useItems: createElementItemsHook({
      fit,
      thumbnailUpdatedMessage,
      useRecords,
      useUpdate,
      useDelete,
      useCreate,
    }),
    useSearch: createElementSearchHook(type, useSearchItems, fit),
    useUpload,
    useCollectionElements,
  };
}
