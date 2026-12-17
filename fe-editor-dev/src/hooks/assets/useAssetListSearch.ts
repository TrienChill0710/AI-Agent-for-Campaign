'use client';

import { useInfiniteQuery, useIsMutating } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LIBRARY_LIST_QUERY_KEY } from '@/hooks/library/useLibraryList';
import {
  type AssetListSearchOrder,
  type AssetListSearchRow,
  type AssetListSearchScope,
  searchAssetList,
} from '@/lib/services/assetListSearch.service';
import { keepListWhileReordering, nextPageParam } from '@/utils/pagination.util';

const assetListSearchQueryKey = (
  scope: AssetListSearchScope,
  text: string,
  order: AssetListSearchOrder = {},
) => [
  LIBRARY_LIST_QUERY_KEY,
  'list-search',
  scope.type,
  scope.libraryId ?? null,
  scope.collectionId ?? null,
  text,
  { orderBy: order.orderBy ?? null, orderDirection: order.orderDirection ?? null },
];

export function useAssetListSearch(scope: AssetListSearchScope, order: AssetListSearchOrder = {}) {
  const [keyword, setKeyword] = useState('');
  const {
    data,
    isPending,
    isFetching,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: assetListSearchQueryKey(scope, keyword, order),
    placeholderData: keepListWhileReordering(assetListSearchQueryKey(scope, keyword, order)),
    queryFn: ({ pageParam }) => searchAssetList(scope, keyword, pageParam, undefined, order),
    initialPageParam: 1,
    getNextPageParam: ({ pagination }) => nextPageParam(pagination),
    enabled: keyword.length > 0,
  });

  const mutating = useIsMutating();
  const hadMutation = useRef(false);
  useEffect(() => {
    if (mutating > 0) hadMutation.current = true;
    else if (hadMutation.current) {
      hadMutation.current = false;
      if (keyword) void refetch();
    }
  }, [mutating, keyword, refetch]);

  const rows = useMemo<AssetListSearchRow[]>(
    () => (data?.pages ?? []).flatMap((page) => page.rows),
    [data],
  );

  return {
    type: scope.type,
    isInCollection: Boolean(scope.libraryId && scope.collectionId),
    rows,
    isLoading: keyword.length > 0 && (isPending || (isError && isFetching)),
    isError,
    paging: { hasNextPage, isFetchingNextPage, fetchNextPage: () => void fetchNextPage() },
    keyword,
    submit: (query: string) => {
      const next = query.trim();
      if (next && next === keyword) void refetch();
      else setKeyword(next);
    },
  };
}

export type AssetListSearch = ReturnType<typeof useAssetListSearch>;
