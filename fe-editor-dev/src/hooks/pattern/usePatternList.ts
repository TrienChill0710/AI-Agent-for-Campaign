'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { PATTERN_QUERY_KEY } from '@/hooks/pattern/invalidatePatternSurfaces';
import { fetchPatterns } from '@/lib/services/pattern.service';
import type { ElementItemListParams, PatternRecord } from '@/types/element.types';
import { keepListWhileReordering, nextPageParam } from '@/utils/pagination.util';

interface PatternListParams extends Omit<ElementItemListParams, 'page'> {
  enabled?: boolean;
}

export const patternListQueryKey = (params: PatternListParams) => [
  PATTERN_QUERY_KEY,
  'list',
  { ...params, libraryId: String(params.libraryId), collectionId: String(params.collectionId) },
];

export function usePatternList({
  libraryId,
  collectionId,
  limit = 20,
  orderBy,
  orderDirection,
  enabled = true,
}: PatternListParams) {
  const params = { libraryId, collectionId, limit, orderBy, orderDirection };

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: patternListQueryKey(params),
      placeholderData: keepListWhileReordering(patternListQueryKey(params)),
      queryFn: ({ pageParam }) => fetchPatterns({ ...params, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
      enabled,
    });

  const patterns = useMemo<PatternRecord[]>(
    () => (data?.pages ?? []).flatMap((page) => page.items),
    [data],
  );

  return {
    patterns,
    totalRecords: data?.pages[0]?.pagination.totalRecords ?? 0,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
