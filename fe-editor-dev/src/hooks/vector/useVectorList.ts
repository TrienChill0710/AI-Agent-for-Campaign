'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { VECTOR_QUERY_KEY } from '@/hooks/vector/invalidateVectorSurfaces';
import { fetchVectors } from '@/lib/services/vector.service';
import type { ElementItemListParams, VectorRecord } from '@/types/element.types';
import { keepListWhileReordering, nextPageParam } from '@/utils/pagination.util';

interface VectorListParams extends Omit<ElementItemListParams, 'page'> {
  enabled?: boolean;
}

export const vectorListQueryKey = (params: VectorListParams) => [
  VECTOR_QUERY_KEY,
  'list',
  { ...params, libraryId: String(params.libraryId), collectionId: String(params.collectionId) },
];

export function useVectorList({
  libraryId,
  collectionId,
  limit = 20,
  orderBy,
  orderDirection,
  enabled = true,
}: VectorListParams) {
  const params = { libraryId, collectionId, limit, orderBy, orderDirection };

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: vectorListQueryKey(params),
      placeholderData: keepListWhileReordering(vectorListQueryKey(params)),
      queryFn: ({ pageParam }) => fetchVectors({ ...params, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
      enabled,
    });

  const vectors = useMemo<VectorRecord[]>(
    () => (data?.pages ?? []).flatMap((page) => page.items),
    [data],
  );

  return {
    vectors,
    totalRecords: data?.pages[0]?.pagination.totalRecords ?? 0,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
