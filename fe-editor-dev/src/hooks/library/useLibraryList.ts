'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { type FetchLibrariesParams, fetchLibraries } from '@/lib/services/library.service';
import type { LibraryRecord } from '@/types/library.types';
import { keepListWhileReordering, nextPageParam } from '@/utils/pagination.util';

export const LIBRARY_LIST_QUERY_KEY = 'libraries';

export const libraryListQueryKey = (params: Omit<FetchLibrariesParams, 'page'>) => [
  LIBRARY_LIST_QUERY_KEY,
  'list',
  params,
];

interface UseLibraryListOptions extends Omit<FetchLibrariesParams, 'page'> {
  enabled?: boolean;
}

export function useLibraryList({
  type,
  limit = 10,
  orderBy,
  orderDirection,
  search,
  enabled = true,
}: UseLibraryListOptions) {
  const params = { type, limit, orderBy, orderDirection, search };

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: libraryListQueryKey(params),
      placeholderData: keepListWhileReordering(libraryListQueryKey(params)),
      queryFn: ({ pageParam }) => fetchLibraries({ ...params, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
      enabled,
    });

  const libraries = useMemo<LibraryRecord[]>(
    () => (data?.pages ?? []).flatMap((page) => page.libraries),
    [data],
  );

  return {
    libraries,
    totalRecords: data?.pages[0]?.pagination.totalRecords ?? 0,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
