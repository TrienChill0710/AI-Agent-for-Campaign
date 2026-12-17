'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { CHARACTER_QUERY_KEY } from '@/hooks/character/invalidateCharacterSurfaces';
import { fetchCharacterRoot, fetchFolderCharacters } from '@/lib/services/character.service';
import type { CharacterItem, CharacterListParams } from '@/types/character.types';
import { toCharacterItem } from '@/utils/character.util';
import { keepListWhileReordering, nextPageParam } from '@/utils/pagination.util';

type CharacterListOptions = Pick<
  CharacterListParams,
  'orderBy' | 'orderDirection' | 'limit' | 'type' | 'search'
> & {
  folderId?: number;
  enabled?: boolean;
};

export const characterListQueryKey = ({
  folderId,
  ...params
}: Omit<CharacterListOptions, 'enabled'>) => [
  CHARACTER_QUERY_KEY,
  'list',
  folderId === undefined ? 'root' : String(folderId),
  params,
];

export function useCharacterList({
  folderId,
  limit = 20,
  orderBy,
  orderDirection,
  type,
  search,
  enabled = true,
}: CharacterListOptions) {
  const params = { limit, orderBy, orderDirection, type, search: search || undefined };

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: characterListQueryKey({ folderId, ...params }),
      placeholderData: keepListWhileReordering(characterListQueryKey({ folderId, ...params })),
      queryFn: ({ pageParam }) =>
        folderId === undefined
          ? fetchCharacterRoot({ ...params, page: pageParam })
          : fetchFolderCharacters(folderId, { ...params, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => nextPageParam(pagination),
      enabled,
    });

  const items = useMemo<CharacterItem[]>(
    () => (data?.pages ?? []).flatMap((page) => page.items.map(toCharacterItem)),
    [data],
  );

  return {
    items,
    isLoading,
    paging: { hasNextPage: !!hasNextPage, isFetchingNextPage, fetchNextPage },
    refetch,
  };
}
