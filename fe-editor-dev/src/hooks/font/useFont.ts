'use client';

import { useQuery } from '@tanstack/react-query';
import { FONT_QUERY_KEY } from '@/hooks/font/invalidateFontSurfaces';
import { fetchFont } from '@/lib/services/font.service';

export const fontDetailQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
) => [FONT_QUERY_KEY, 'detail', String(libraryId), String(collectionId), String(id)];

interface UseFontOptions {
  enabled?: boolean;
}

export function useFont(
  libraryId: number | string,
  collectionId: number | string,
  id: number | string,
  { enabled = true }: UseFontOptions = {},
) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: fontDetailQueryKey(libraryId, collectionId, id),
    queryFn: () => fetchFont(libraryId, collectionId, id),
    enabled,
  });

  return { font: data, isLoading, isError, error, refetch };
}
