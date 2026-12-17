'use client';

import { useQuery } from '@tanstack/react-query';
import { CLIPART_QUERY_KEY } from '@/hooks/clipart/invalidateClipartSurfaces';
import { searchCliparts } from '@/lib/services/clipart.service';
import type { ClipartRecord } from '@/types/library.types';

const NO_MATCHES: ClipartRecord[] = [];

export const clipartSearchQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) => [CLIPART_QUERY_KEY, 'search', String(libraryId), String(collectionId), text];

export function useClipartSearch(
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) {
  const keyword = text.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: clipartSearchQueryKey(libraryId, collectionId, keyword),
    queryFn: () => searchCliparts(libraryId, collectionId, keyword),
    enabled: keyword.length > 0,
    placeholderData: (previous) => previous,
  });

  return { cliparts: data ?? NO_MATCHES, isLoading: keyword.length > 0 && isLoading, isError };
}
