'use client';

import { useQuery } from '@tanstack/react-query';
import { FONT_QUERY_KEY } from '@/hooks/font/invalidateFontSurfaces';
import { searchFonts } from '@/lib/services/font.service';
import type { FontRecord } from '@/types/element.types';

const NO_MATCHES: FontRecord[] = [];

export const fontSearchQueryKey = (
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) => [FONT_QUERY_KEY, 'search', String(libraryId), String(collectionId), text];

export function useSearchFonts(
  libraryId: number | string,
  collectionId: number | string,
  text: string,
) {
  const keyword = text.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: fontSearchQueryKey(libraryId, collectionId, keyword),
    queryFn: () => searchFonts(libraryId, collectionId, keyword),
    enabled: keyword.length > 0,
    placeholderData: (previous) => previous,
  });

  return { fonts: data ?? NO_MATCHES, isLoading: keyword.length > 0 && isLoading, isError };
}
