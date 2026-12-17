'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { artworkTextureQueryOptions } from '@/hooks/artwork/useArtworkTextureUrl';
import { toCampaignArtworkPages } from '@/lib/campaign/campaignSlotPages';

export function useArtworkPages(artworkId: string | number | null | undefined, enabled = true) {
  const id = Number(artworkId);
  const isActive = enabled && artworkId != null && Number.isInteger(id) && id > 0;
  const {
    data: response,
    isLoading,
    isError,
  } = useQuery({
    ...artworkTextureQueryOptions(id),
    enabled: isActive,
  });
  const artwork = response?.data;
  const pages = useMemo(() => toCampaignArtworkPages(artwork?.pages), [artwork?.pages]);
  return useMemo(
    () => ({
      pages,
      isFetched: !!artwork,
      isLoading: isActive && isLoading,
      isError: isActive && isError,
    }),
    [artwork, isActive, isError, isLoading, pages],
  );
}
