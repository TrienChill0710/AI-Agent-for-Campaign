'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { COLOR_QUERY_KEY } from '@/hooks/color/invalidateColorSurfaces';
import { fetchColors } from '@/lib/services/color.service';
import type { ElementItemListParams, ColorRecord } from '@/types/element.types';
import { keepListWhileReordering, nextPageParam } from '@/utils/pagination.util';

type ColorListParams = Omit<ElementItemListParams, 'page'>;

export const colorListQueryKey = (params: ColorListParams) => [
  COLOR_QUERY_KEY,
  'list',
  { ...params, libraryId: String(params.libraryId), collectionId: String(params.collectionId) },
];

export function useColorList({
  libraryId,
  collectionId,
  limit = 20,
  orderBy,
  orderDirection,
}: ColorListParams) {
  const params = { libraryId, collectionId, limit, orderBy, orderDirection };

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: colorListQueryKey(params),
      placeholderData: keepListWhileReordering(colorListQueryKey(params)),
      queryFn: ({ pageParam }) => fetchColors({ ...params, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
    });

  const colors = useMemo<ColorRecord[]>(
    () => (data?.pages ?? []).flatMap((page) => page.items),
    [data],
  );

  return {
    colors,
    totalRecords: data?.pages[0]?.pagination.totalRecords ?? 0,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
