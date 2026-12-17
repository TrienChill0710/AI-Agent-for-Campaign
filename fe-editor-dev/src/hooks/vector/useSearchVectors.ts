'use client';

import { useQuery } from '@tanstack/react-query';
import { VECTOR_QUERY_KEY } from '@/hooks/vector/invalidateVectorSurfaces';
import { searchVectors } from '@/lib/services/vector.service';
import type { VectorRecord } from '@/types/element.types';

const NO_MATCHES: VectorRecord[] = [];

export const vectorSearchQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) => [VECTOR_QUERY_KEY, 'search', String(libraryId), String(collectionId), text];

export function useSearchVectors(
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) {
  const keyword = text.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: vectorSearchQueryKey(libraryId, collectionId, keyword),
    queryFn: () => searchVectors(libraryId, collectionId, keyword),
    enabled: keyword.length > 0,
    placeholderData: (previous) => previous,
  });

  return { vectors: data ?? NO_MATCHES, isLoading: keyword.length > 0 && isLoading, isError };
}
