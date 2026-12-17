'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { mockupControllerFindAllInfiniteOptions } from '@/lib/api/@tanstack/react-query.gen';
import type { Order } from '@/lib/api/types.gen';
import type { MockupListItemResponseDto } from '@/lib/api/types.gen';

export interface MockupListSort {
  orderBy: string;
  orderDirection: Order;
}

interface UseMockupInfiniteListOptions {
  search?: string;
  sort?: MockupListSort;
  limit?: number;
  enabled?: boolean;
}

export function useMockupInfiniteList({
  search,
  sort,
  limit = 20,
  enabled = true,
}: UseMockupInfiniteListOptions = {}) {
  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      ...mockupControllerFindAllInfiniteOptions({
        query: { limit, search: search || undefined, ...sort },
      }),
      enabled,
      initialPageParam: 1,
      getNextPageParam: (lastPage) => {
        const pagination = lastPage.data?.pagination;
        if (!pagination) return undefined;
        return pagination.currentPage < pagination.totalPages
          ? pagination.currentPage + 1
          : undefined;
      },
    });

  const mockups = useMemo<MockupListItemResponseDto[]>(
    () => (data?.pages ?? []).flatMap((page) => page.data?.data ?? []),
    [data],
  );

  return {
    mockups,
    pageCount: data?.pages.length ?? 0,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
