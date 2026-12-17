'use client';

import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import toast from '@/components/system/Toast/Toast';
import { ARTWORK_LIST_QUERY_KEY, ARTWORK_PAGE_SIZE } from '@/constants/artwork.constants';
import { ArtWork } from '@/lib/api/sdk.gen';
import {
  fetchArtworkList,
  getArtworkListPayload,
  getNextArtworkPageParam,
  mapArtworkSortToApi,
  type ArtworkListApiType,
  type ArtworkListResponse,
} from '@/lib/artwork/artworkListApi';
import type { ArtworkItem, FilterKey, SortKey } from '@/types/artwork.types';
import { getArtworkItemKey, isArtworkFolderItem } from '@/types/artwork.types';
import { isNotFoundError } from '@/utils/error.util';

interface UseArtworkCollectionStateParams {
  folderId?: string;
  submittedSearchText: string;
  sortBy: SortKey;
  filterBy: FilterKey;
}

const FALLBACK_FOLDER_TITLE = 'Folder';

function mapFilterToApiType(filterBy: FilterKey): ArtworkListApiType {
  if (filterBy === 'project') return 'ARTWORK';
  if (filterBy === 'folder') return 'FOLDER';
  return 'ALL';
}

export function useArtworkCollectionState({
  folderId,
  submittedSearchText,
  sortBy,
  filterBy,
}: UseArtworkCollectionStateParams) {
  const queryClient = useQueryClient();

  const rootArtworkListQuery = useInfiniteQuery({
    queryKey: ['artwork-list', 'root', submittedSearchText, sortBy, filterBy],
    queryFn: ({ pageParam, signal }) =>
      fetchArtworkList({
        limit: ARTWORK_PAGE_SIZE,
        page: pageParam,
        search: submittedSearchText,
        sort: mapArtworkSortToApi(sortBy),
        type: mapFilterToApiType(filterBy),
        signal,
      }),
    enabled: !folderId,
    initialPageParam: 1,
    getNextPageParam: getNextArtworkPageParam,
  });

  const folderArtworkListQuery = useInfiniteQuery({
    queryKey: ['artwork-list', 'folder', folderId ?? null, submittedSearchText, sortBy],
    queryFn: async ({ pageParam, signal }) => {
      const numericFolderId = Number(folderId);
      const { data } = await ArtWork.artworkControllerFindAllInFolder({
        path: { id: numericFolderId },
        query: {
          limit: ARTWORK_PAGE_SIZE,
          page: pageParam,
          search: submittedSearchText.trim() || undefined,
          ...mapArtworkSortToApi(sortBy),
        },
        signal,
        throwOnError: true,
      });

      return data as ArtworkListResponse;
    },
    enabled: Boolean(folderId),
    initialPageParam: 1,
    getNextPageParam: getNextArtworkPageParam,
  });

  const folderOptionsQuery = useQuery({
    queryKey: ['artwork-list', 'folder-options'],
    queryFn: async ({ signal }) => {
      const folders: ArtworkItem[] = [];
      let page = 1;

      for (;;) {
        const data = await fetchArtworkList({
          limit: ARTWORK_PAGE_SIZE,
          page,
          type: 'FOLDER',
          signal,
        });

        const payload = getArtworkListPayload(data);
        folders.push(...(payload.data ?? []));

        const pagination = payload.pagination;
        if (
          !pagination?.currentPage ||
          !pagination?.totalPages ||
          pagination.currentPage >= pagination.totalPages
        ) {
          break;
        }

        page = pagination.currentPage + 1;
      }

      return folders;
    },
  });

  const allFolders = useMemo(
    () => (folderOptionsQuery.data ?? []).filter(isArtworkFolderItem),
    [folderOptionsQuery.data],
  );

  const moveFolderOptions = useMemo(
    () => (folderId ? allFolders.filter((folder) => String(folder.id) !== folderId) : allFolders),
    [allFolders, folderId],
  );

  const folderNotFound = useMemo(() => {
    if (!folderId || !folderArtworkListQuery.isError) {
      return false;
    }

    return isNotFoundError(folderArtworkListQuery.error);
  }, [folderArtworkListQuery.error, folderArtworkListQuery.isError, folderId]);

  const rootRemoteItems = useMemo(
    () =>
      (rootArtworkListQuery.data?.pages ?? []).flatMap(
        (page) => getArtworkListPayload(page).data ?? [],
      ),
    [rootArtworkListQuery.data?.pages],
  );

  const folderRemoteItems = useMemo(
    () =>
      (folderArtworkListQuery.data?.pages ?? []).flatMap(
        (page) => getArtworkListPayload(page).data ?? [],
      ),
    [folderArtworkListQuery.data?.pages],
  );

  const allItems = useMemo(
    () => (folderId ? [...rootRemoteItems, ...folderRemoteItems] : rootRemoteItems),
    [folderId, folderRemoteItems, rootRemoteItems],
  );

  const folderItems = useMemo(
    () => (folderId ? folderRemoteItems : []),
    [folderId, folderRemoteItems],
  );

  const getItemTitle = (item: ArtworkItem) => item.name;

  const currentFolder = useMemo(() => {
    if (!folderId) {
      return null;
    }

    return (
      rootRemoteItems.find((item) => isArtworkFolderItem(item) && String(item.id) === folderId) ??
      allFolders.find((item) => String(item.id) === folderId) ?? {
        id: Number(folderId),
        shopId: 0,
        type: 'FOLDER',
        name: FALLBACK_FOLDER_TITLE,
        thumbnail: null,
        createdAt: '',
        updatedAt: '',
        artworkCount: folderItems.length,
      }
    );
  }, [allFolders, folderId, folderItems.length, rootRemoteItems]);

  const topLevelItems = useMemo(
    () => rootRemoteItems.filter((item) => !item.folderId),
    [rootRemoteItems],
  );

  const projectCountsByFolderId = useMemo(() => {
    return allItems.reduce<Record<string, number>>((acc, item) => {
      if (!item.folderId) {
        return acc;
      }

      acc[item.folderId] = (acc[item.folderId] ?? 0) + 1;
      return acc;
    }, {});
  }, [allItems]);

  const findItemByKey = (itemKey: string) =>
    allItems.find((item) => getArtworkItemKey(item) === itemKey);

  const findArtworkIds = (itemKeys: string[]) =>
    itemKeys.flatMap((itemKey) => {
      const target = findItemByKey(itemKey);
      return target && !isArtworkFolderItem(target) ? [target.id] : [];
    });

  const renameItem = (itemId: string, title: string) => {
    const target = findItemByKey(itemId);

    if (!target) {
      throw new Error('Item not found.');
    }

    return (async () => {
      try {
        if (isArtworkFolderItem(target)) {
          await ArtWork.artworkControllerUpdateFolder({
            path: { id: target.id },
            body: { name: title },
            throwOnError: true,
          });
        } else {
          await ArtWork.artworkControllerUpdate({
            path: { id: target.id },
            body: { name: title },
            throwOnError: true,
          });
        }
      } catch (error) {
        if (isNotFoundError(error)) {
          toast.warn('Item no longer exists.');
          await queryClient.invalidateQueries({
            queryKey: ARTWORK_LIST_QUERY_KEY,
          });
          return;
        }

        throw error;
      }

      await queryClient.invalidateQueries({ queryKey: ARTWORK_LIST_QUERY_KEY });
    })();
  };

  const createFolder = async (title: string) => {
    const { data } = await ArtWork.artworkControllerCreateFolder({
      body: { name: title },
      throwOnError: true,
    });

    await queryClient.invalidateQueries({ queryKey: ARTWORK_LIST_QUERY_KEY });

    const nextFolderId = data?.data?.id;
    if (nextFolderId === undefined || nextFolderId === null) {
      throw new Error('Folder creation succeeded but no folder id was returned.');
    }

    return String(nextFolderId);
  };

  const moveItemsToFolder = async (itemIds: string[], nextFolderId: string) => {
    const artworkIds = findArtworkIds(itemIds);
    const folderIdNumber = Number(nextFolderId);

    if (artworkIds.length === 0 || !Number.isFinite(folderIdNumber)) {
      return;
    }

    try {
      await ArtWork.artworkControllerMoveToFolder({
        body: {
          artworkIds,
          folderId: folderIdNumber,
        },
        throwOnError: true,
      });
    } catch (error) {
      if (isNotFoundError(error)) {
        toast.warn('Destination folder no longer exists.');
        await queryClient.invalidateQueries({
          queryKey: ARTWORK_LIST_QUERY_KEY,
        });
      }

      throw error;
    }

    await queryClient.invalidateQueries({ queryKey: ARTWORK_LIST_QUERY_KEY });
  };

  const duplicateItem = async (itemId: string) => {
    const target = findItemByKey(itemId);

    if (!target) {
      throw new Error('Item not found.');
    }

    const { data } = await ArtWork.artworkControllerDuplicate({
      path: { id: target.id },
      throwOnError: true,
    });

    await queryClient.invalidateQueries({ queryKey: ARTWORK_LIST_QUERY_KEY });

    const createdId = data?.data?.id;
    return createdId === undefined || createdId === null
      ? []
      : [getArtworkItemKey({ id: createdId, type: 'ARTWORK' })];
  };

  const duplicateItems = async (itemIds: string[]) => {
    const ids = findArtworkIds(itemIds);

    if (ids.length === 0) {
      return [];
    }

    const { data } = await ArtWork.artworkControllerDuplicateMany({
      body: { ids },
      throwOnError: true,
    });

    await queryClient.invalidateQueries({ queryKey: ARTWORK_LIST_QUERY_KEY });

    return (data?.data ?? []).map((item) => getArtworkItemKey({ id: item.id, type: 'ARTWORK' }));
  };

  const removeItemFromFolder = async (itemId: string) => {
    const target = findItemByKey(itemId);

    if (!target) {
      throw new Error('Item not found.');
    }

    await ArtWork.artworkControllerRemoveFromFolder({
      body: {
        artworkIds: [target.id],
        ...(folderId ? { folderId: Number(folderId) } : {}),
      },
      throwOnError: true,
    });

    await queryClient.invalidateQueries({ queryKey: ARTWORK_LIST_QUERY_KEY });
  };

  const deleteManyItems = async (itemIds: string[]) => {
    const folderIds: number[] = [];
    const artworkIds: number[] = [];

    itemIds.forEach((itemId) => {
      const target = findItemByKey(itemId);
      if (!target) return;

      if (isArtworkFolderItem(target)) {
        folderIds.push(target.id);
      } else {
        artworkIds.push(target.id);
      }
    });

    if (folderIds.length === 0 && artworkIds.length === 0) {
      return;
    }

    try {
      if (folderIds.length > 0) {
        await ArtWork.artworkControllerRemoveFolders({
          body: { ids: folderIds },
          throwOnError: true,
        });
      }

      if (artworkIds.length > 0) {
        await ArtWork.artworkControllerRemoveMany({
          body: { ids: artworkIds },
          throwOnError: true,
        });
      }
    } catch (error) {
      if (isNotFoundError(error)) {
        await queryClient.invalidateQueries({
          queryKey: ARTWORK_LIST_QUERY_KEY,
        });
      }

      throw error;
    }

    await queryClient.invalidateQueries({ queryKey: ARTWORK_LIST_QUERY_KEY });
  };

  const deleteSingleItem = async (itemId: string) => {
    const target = findItemByKey(itemId);

    if (!target) {
      throw new Error('Item not found.');
    }

    try {
      if (isArtworkFolderItem(target)) {
        await ArtWork.artworkControllerRemoveFolders({
          body: { ids: [target.id] },
          throwOnError: true,
        });
      } else {
        await ArtWork.artworkControllerRemoveMany({
          body: { ids: [target.id] },
          throwOnError: true,
        });
      }
    } catch (error) {
      if (isNotFoundError(error)) {
        await queryClient.invalidateQueries({
          queryKey: ARTWORK_LIST_QUERY_KEY,
        });
      }

      throw error;
    }

    await queryClient.invalidateQueries({ queryKey: ARTWORK_LIST_QUERY_KEY });
  };

  return {
    allItems,
    currentFolder,
    topLevelItems,
    folderItems,
    moveFolderOptions,
    projectCountsByFolderId,
    getItemTitle,
    createFolder,
    renameItem,
    moveItemsToFolder,
    removeItemFromFolder,
    duplicateItem,
    duplicateItems,
    deleteManyItems,
    deleteSingleItem,
    isLoading: folderId ? folderArtworkListQuery.isLoading : rootArtworkListQuery.isLoading,
    isFetchingNextPage: folderId
      ? folderArtworkListQuery.isFetchingNextPage
      : rootArtworkListQuery.isFetchingNextPage,
    hasNextPage: folderId ? folderArtworkListQuery.hasNextPage : rootArtworkListQuery.hasNextPage,
    fetchNextPage: folderId
      ? folderArtworkListQuery.fetchNextPage
      : rootArtworkListQuery.fetchNextPage,
    isError: folderId ? folderArtworkListQuery.isError : rootArtworkListQuery.isError,
    folderNotFound,
  };
}
