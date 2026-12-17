'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { FONT_QUERY_KEY } from '@/hooks/font/invalidateFontSurfaces';
import { fetchFonts } from '@/lib/services/font.service';
import type { ElementItemListParams, FontRecord } from '@/types/element.types';
import { keepListWhileReordering, nextPageParam } from '@/utils/pagination.util';

interface FontListParams extends Omit<ElementItemListParams, 'page'> {
  enabled?: boolean;
}

export const fontListQueryKey = (params: FontListParams) => [
  FONT_QUERY_KEY,
  'list',
  { ...params, libraryId: String(params.libraryId), collectionId: String(params.collectionId) },
];

export function useFontList({
  libraryId,
  collectionId,
  limit = 20,
  orderBy,
  orderDirection,
  enabled = true,
}: FontListParams) {
  const params = { libraryId, collectionId, limit, orderBy, orderDirection };

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: fontListQueryKey(params),
      placeholderData: keepListWhileReordering(fontListQueryKey(params)),
      queryFn: ({ pageParam }) => fetchFonts({ ...params, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
      enabled,
    });

  const fonts = useMemo<FontRecord[]>(
    () => (data?.pages ?? []).flatMap((page) => page.items),
    [data],
  );

  return {
    fonts,
    totalRecords: data?.pages[0]?.pagination.totalRecords ?? 0,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
