'use client';

import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type UseInfiniteQueryResult,
} from '@tanstack/react-query';
import { useCallback, useEffect, useMemo } from 'react';
import { OBJECT_TOAST } from '@/constants/artworkObject.constants';
import { useFolderLoadError } from '@/hooks/artwork/useObjectFolderNavigation';
import {
  fetchArtworkObjectRootPage,
  fetchArtworkObjectsInFolderPage,
} from '@/lib/artwork/artworkObjectFolderBrowseApi';
import {
  fetchAllArtworkObjectFolders,
  fetchArtworkObjectsPage,
  type ObjectLibraryPage,
} from '@/lib/artwork/artworkObjectLibraryApi';
import type { ArtworkLibraryEntry, ArtworkObjectFolder } from '@/stores/artwork/objectStore';

/** Prefix shared by every object-library query. */
export const ARTWORK_OBJECT_QUERY_KEY = ['artwork-object'] as const;

/**
 * The object-library lists, each its own query under the prefix:
 * - `panel`: Object panel grid (root: folders + loose objects; or one folder's objects)
 * - `manage`: Manage modal grid (same levels, plus counts, last used)
 * - `folder-options`: every folder, for the Move-to-folder picker
 */
export type ArtworkObjectQueryScope = 'panel' | 'manage' | 'folder-options';

const ALL_SCOPES: readonly ArtworkObjectQueryScope[] = ['panel', 'manage', 'folder-options'];

/** Lists that show objects vs. folders: the panel and modal show both, the move picker only folders. */
export const OBJECT_LIST_SCOPES: readonly ArtworkObjectQueryScope[] = ['panel', 'manage'];
export const FOLDER_LIST_SCOPES: readonly ArtworkObjectQueryScope[] = ALL_SCOPES;

/** Mutations invalidate explicitly, so remounting the panel needn't refetch. */
export const LIBRARY_STALE_TIME_MS = 60_000;

/** One toast per failed fetch, via the query cache (see `toastQueryMetaError`). */
export const LIBRARY_QUERY_META = { errorMessage: OBJECT_TOAST.loadFailed };

/** Where a level list's key holds its folder id (`[prefix, scope, folderServerId, ...]`). */
const LEVEL_KEY_INDEX = ARTWORK_OBJECT_QUERY_KEY.length + 1;

/** Key of a list scoped to one library level: the root (`null`) or a folder. */
export function libraryLevelQueryKey(
  scope: ArtworkObjectQueryScope,
  folderServerId: number | null,
  ...filters: unknown[]
) {
  return [...ARTWORK_OBJECT_QUERY_KEY, scope, folderServerId, ...filters];
}

/** Options shared by the panel and modal lists, which both browse root/folder levels. */
export function libraryLevelQueryOptions(folderServerId: number | null) {
  return {
    staleTime: LIBRARY_STALE_TIME_MS,
    // Keep the current grid while a new search/sort/filter loads instead of
    // flashing a skeleton, but not across levels (entering or leaving a folder).
    placeholderData: <T>(
      previous: T | undefined,
      previousQuery?: { queryKey: readonly unknown[] },
    ) => (previousQuery?.queryKey[LEVEL_KEY_INDEX] === folderServerId ? previous : undefined),
    // Folder lists toast through `useFolderLoadError` (it handles the 404 case).
    meta: folderServerId === null ? LIBRARY_QUERY_META : undefined,
  };
}

const EMPTY_FOLDERS: ArtworkObjectFolder[] = [];
const EMPTY_ITEMS: never[] = [];
const EMPTY_PREVIEWS: string[] = [];

/**
 * Invalidates the given library lists (all by default) and resolves once the
 * mounted ones have refetched. Lists not on screen are only marked stale, so
 * they cost nothing until they mount again.
 */
export function useInvalidateArtworkObjects(): (
  scopes?: readonly ArtworkObjectQueryScope[],
) => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(
    async (scopes = ALL_SCOPES) => {
      await Promise.all(
        scopes.map((scope) =>
          queryClient.invalidateQueries({ queryKey: [...ARTWORK_OBJECT_QUERY_KEY, scope] }),
        ),
      );
    },
    [queryClient],
  );
}

/**
 * Flattens an infinite library query into the shape the grids render. A failed
 * next page keeps the loaded items (only the toast reports it); `isError` means
 * nothing could be shown.
 */
export function useInfiniteLibraryResult<T>(
  query: UseInfiniteQueryResult<InfiniteData<ObjectLibraryPage<T>, unknown>>,
) {
  const { data, refetch, fetchNextPage } = query;
  const items = useMemo(() => data?.pages.flatMap((page) => page.items) ?? EMPTY_ITEMS, [data]);
  const retry = useCallback(() => void refetch(), [refetch]);
  const loadMore = useCallback(() => void fetchNextPage(), [fetchNextPage]);
  const isError = query.isError && !data;
  // Root pages drop objects that sit in a folder client-side, so a loaded page
  // can come back empty while more exist: keep loading instead of showing the
  // empty state (same exposure as the artwork listing's root).
  const isStalledEmpty =
    data !== undefined && items.length === 0 && query.hasNextPage && !query.isFetching;
  useEffect(() => {
    if (isStalledEmpty) void fetchNextPage();
  }, [isStalledEmpty, fetchNextPage]);
  return {
    items,
    isLoading:
      !isError &&
      (query.isPending || isStalledEmpty || (items.length === 0 && query.isFetchingNextPage)),
    isError,
    /** Showing the previous search's items while the new one loads. */
    isPlaceholderData: query.isPlaceholderData,
    retry,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: loadMore,
  };
}

/**
 * Object panel library. Browsing works like the artwork listing: the root shows
 * folders plus objects in no folder, an open folder shows its objects. A search
 * at the root covers every object (`/panel`), so the panel stays the quick way
 * to find one; inside a folder it is scoped to that folder.
 */
export function useArtworkObjectPanelLibrary(
  search: string,
  folder: ArtworkObjectFolder | null = null,
  onFolderMissing?: () => void,
) {
  const folderServerId = folder?.serverId ?? null;
  const trimmedSearch = search.trim();
  const query = useInfiniteQuery({
    queryKey: libraryLevelQueryKey('panel', folderServerId, trimmedSearch),
    queryFn: ({ pageParam }): Promise<ObjectLibraryPage<ArtworkLibraryEntry>> => {
      if (folderServerId !== null) {
        return fetchArtworkObjectsInFolderPage(folderServerId, { page: pageParam, search });
      }
      return trimmedSearch
        ? fetchArtworkObjectsPage({ page: pageParam, search })
        : fetchArtworkObjectRootPage({ page: pageParam });
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    ...libraryLevelQueryOptions(folderServerId),
  });
  useFolderLoadError(folder, query.error, query.isFetching, onFolderMissing);
  const { items, ...rest } = useInfiniteLibraryResult<ArtworkLibraryEntry>(query);
  return { entries: items, ...rest };
}

/** How many object thumbnails a folder tile previews (the folder art holds three cards). */
const FOLDER_PREVIEW_LIMIT = 3;

/**
 * Thumbnails of a folder's newest objects for its tile (panel and Manage modal).
 * The folder row carries no previews, so this reads the folder's first page; it
 * sits under the `panel` scope so every object/folder mutation refreshes it.
 */
export function useObjectFolderPreviews(folder: ArtworkObjectFolder): string[] {
  const { data } = useQuery({
    queryKey: libraryLevelQueryKey('panel', folder.serverId, 'previews'),
    queryFn: async () => {
      const { items } = await fetchArtworkObjectsInFolderPage(folder.serverId, {
        page: 1,
        limit: FOLDER_PREVIEW_LIMIT,
      });
      return items.flatMap((item) => (item.thumbnailUrl ? [item.thumbnailUrl] : []));
    },
    staleTime: LIBRARY_STALE_TIME_MS,
    enabled: folder.objectCount > 0,
  });
  return data ?? EMPTY_PREVIEWS;
}

/** Every folder, for the Move-to-folder picker; only fetched while `enabled`. */
export function useArtworkObjectFolderOptions(enabled: boolean): ArtworkObjectFolder[] {
  const { data } = useQuery({
    queryKey: [...ARTWORK_OBJECT_QUERY_KEY, 'folder-options'],
    queryFn: fetchAllArtworkObjectFolders,
    staleTime: LIBRARY_STALE_TIME_MS,
    enabled,
  });
  return data ?? EMPTY_FOLDERS;
}
