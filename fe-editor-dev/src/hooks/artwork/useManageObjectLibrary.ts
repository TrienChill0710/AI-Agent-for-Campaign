'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import {
  libraryLevelQueryKey,
  libraryLevelQueryOptions,
  useInfiniteLibraryResult,
} from '@/hooks/artwork/useArtworkObjectLibrary';
import { useFolderLoadError } from '@/hooks/artwork/useObjectFolderNavigation';
import {
  fetchArtworkObjectRootPage,
  fetchArtworkObjectsInFolderPage,
} from '@/lib/artwork/artworkObjectFolderBrowseApi';
import type { ObjectLibraryPage } from '@/lib/artwork/artworkObjectLibraryApi';
import type {
  ArtworkLibraryEntry,
  ArtworkObjectFolder,
  ArtworkObjectTypeFilter,
} from '@/stores/artwork/objectStore';
import type { SortKey } from '@/types/artwork.types';

interface ManageObjectLibraryFilters {
  search: string;
  sortBy: SortKey;
  typeFilter: ArtworkObjectTypeFilter;
  /** The open folder, or null for the library root. */
  folder: ArtworkObjectFolder | null;
  /** The open folder no longer exists (404): go back to the root. */
  onFolderMissing?: () => void;
}

/**
 * Manage modal grid, like the artwork listing: the root shows folders and the
 * objects in no folder; an open folder shows only its objects. Search and sort
 * run server-side within the current level, loaded page by page on scroll.
 */
export function useManageObjectLibrary({
  search,
  sortBy,
  typeFilter,
  folder,
  onFolderMissing,
}: ManageObjectLibraryFilters) {
  const folderServerId = folder?.serverId ?? null;
  const query = useInfiniteQuery({
    queryKey: libraryLevelQueryKey(
      'manage',
      folderServerId,
      search.trim(),
      sortBy,
      // A folder holds objects only, so the type filter doesn't apply inside one.
      folderServerId === null ? typeFilter : null,
    ),
    queryFn: ({ pageParam }): Promise<ObjectLibraryPage<ArtworkLibraryEntry>> =>
      folderServerId === null
        ? fetchArtworkObjectRootPage({ page: pageParam, search, sortBy, typeFilter })
        : fetchArtworkObjectsInFolderPage(folderServerId, { page: pageParam, search, sortBy }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    ...libraryLevelQueryOptions(folderServerId),
  });
  useFolderLoadError(folder, query.error, query.isFetching, onFolderMissing);
  const { items, ...rest } = useInfiniteLibraryResult<ArtworkLibraryEntry>(query);
  return { entries: items, ...rest };
}
