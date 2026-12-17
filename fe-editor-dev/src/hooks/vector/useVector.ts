'use client';

import { useQuery } from '@tanstack/react-query';
import { VECTOR_QUERY_KEY } from '@/hooks/vector/invalidateVectorSurfaces';
import { fetchVector } from '@/lib/services/vector.service';

export const vectorDetailQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
) => [VECTOR_QUERY_KEY, 'detail', String(libraryId), String(collectionId), String(id)];

interface UseVectorOptions {
  enabled?: boolean;
}

export function useVector(
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  { enabled = true }: UseVectorOptions = {},
) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: vectorDetailQueryKey(libraryId, collectionId, id),
    queryFn: () => fetchVector(libraryId, collectionId, id),
    enabled,
  });

  return { vector: data, isLoading, isError, error, refetch };
}
