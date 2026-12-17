'use client';

import { useQuery } from '@tanstack/react-query';
import { COLOR_QUERY_KEY } from '@/hooks/color/invalidateColorSurfaces';
import { searchColors } from '@/lib/services/color.service';
import type { ColorRecord } from '@/types/element.types';

const NO_MATCHES: ColorRecord[] = [];

export const colorSearchQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) => [COLOR_QUERY_KEY, 'search', String(libraryId), String(collectionId), text];

export function useSearchColors(
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) {
  const keyword = text.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: colorSearchQueryKey(libraryId, collectionId, keyword),
    queryFn: () => searchColors(libraryId, collectionId, keyword),
    enabled: keyword.length > 0,
    placeholderData: (previous) => previous,
  });

  return { colors: data ?? NO_MATCHES, isLoading: keyword.length > 0 && isLoading, isError };
}
