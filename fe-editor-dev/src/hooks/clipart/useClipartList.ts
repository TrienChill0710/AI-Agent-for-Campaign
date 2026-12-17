'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { CLIPART_QUERY_KEY } from '@/hooks/clipart/invalidateClipartSurfaces';
import { type FetchClipartsParams, fetchCliparts } from '@/lib/services/clipart.service';
import type { ClipartRecord } from '@/types/library.types';
import { keepListWhileReordering, nextPageParam } from '@/utils/pagination.util';

export const clipartListQueryKey = (params: Omit<FetchClipartsParams, 'page'>) => [
  CLIPART_QUERY_KEY,
  'list',
  { ...params, libraryId: String(params.libraryId), collectionId: String(params.collectionId) },
];

interface UseClipartListOptions extends Omit<FetchClipartsParams, 'page'> {
  enabled?: boolean;
}

export function useClipartList({
  libraryId,
  collectionId,
  limit = 20,
  orderBy,
  orderDirection,
  enabled = true,
}: UseClipartListOptions) {
  const params = { libraryId, collectionId, limit, orderBy, orderDirection };

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: clipartListQueryKey(params),
      placeholderData: keepListWhileReordering(clipartListQueryKey(params)),
      queryFn: ({ pageParam }) => fetchCliparts({ ...params, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
      enabled,
    });

  const cliparts = useMemo<ClipartRecord[]>(
    () => (data?.pages ?? []).flatMap((page) => page.cliparts),
    [data],
  );

  return {
    cliparts,
    totalRecords: data?.pages[0]?.pagination.totalRecords ?? 0,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
