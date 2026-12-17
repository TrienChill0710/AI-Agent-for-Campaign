'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { type FetchCollectionsParams, fetchCollections } from '@/lib/services/collection.service';
import type { CollectionRecord } from '@/types/library.types';
import { keepListWhileReordering, nextPageParam } from '@/utils/pagination.util';

export const collectionListQueryKey = (params: Omit<FetchCollectionsParams, 'page'>) => [
  'collections',
  'list',
  { ...params, libraryId: String(params.libraryId) },
];

interface UseCollectionListOptions extends Omit<FetchCollectionsParams, 'page'> {
  enabled?: boolean;
}

export function useCollectionList({
  libraryId,
  limit = 20,
  orderBy,
  orderDirection,
  search,
  enabled = true,
}: UseCollectionListOptions) {
  const params = { libraryId, limit, orderBy, orderDirection, search };

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: collectionListQueryKey(params),
      placeholderData: keepListWhileReordering(collectionListQueryKey(params)),
      queryFn: ({ pageParam }) => fetchCollections({ ...params, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
      enabled,
    });

  const collections = useMemo<CollectionRecord[]>(
    () => (data?.pages ?? []).flatMap((page) => page.collections),
    [data],
  );

  return {
    collections,
    totalRecords: data?.pages[0]?.pagination.totalRecords ?? 0,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
