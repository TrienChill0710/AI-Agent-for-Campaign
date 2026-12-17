'use client';

import { useQuery } from '@tanstack/react-query';
import { searchCollections } from '@/lib/services/collection.service';
import type { CollectionSearchMatches } from '@/types/library.types';

const EMPTY_MATCHES: CollectionSearchMatches = { collections: [], items: [] };

export const collectionSearchQueryKey = (libraryId: number | string, text: string) => [
  'collections',
  'search',
  String(libraryId),
  text,
];

export function useCollectionSearch(libraryId: number | string, text: string) {
  const keyword = text.trim();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: collectionSearchQueryKey(libraryId, keyword),
    queryFn: () => searchCollections(libraryId, keyword),
    enabled: keyword.length > 0,
    placeholderData: (previous) => previous,
  });

  return {
    matches: data ?? EMPTY_MATCHES,
    isLoading: keyword.length > 0 && isLoading,
    isError,
    error,
    refetch,
  };
}
