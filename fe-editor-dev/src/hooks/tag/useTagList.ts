'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { TAG_LIST_STALE_TIME } from '@/constants/common.constant';
import { type FetchTagsParams, fetchTags } from '@/lib/services/tag.service';
import type { TagRecord } from '@/types/library.types';
import { nextPageParam } from '@/utils/pagination.util';

export const TAG_LIST_QUERY_KEY = 'tags';

export const tagListQueryKey = (params: Omit<FetchTagsParams, 'page'>) => [
  TAG_LIST_QUERY_KEY,
  'list',
  params,
];

interface UseTagListOptions extends Omit<FetchTagsParams, 'page'> {
  enabled?: boolean;
}

export function useTagList({ limit = 20, search, enabled = true }: UseTagListOptions = {}) {
  const params = { limit, search };

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: tagListQueryKey(params),
      queryFn: ({ pageParam }) => fetchTags({ ...params, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
      enabled,
      staleTime: TAG_LIST_STALE_TIME,
    });

  const tags = useMemo<TagRecord[]>(() => (data?.pages ?? []).flatMap((page) => page.tags), [data]);

  return {
    tags,
    totalRecords: data?.pages[0]?.pagination.totalRecords ?? 0,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
