'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { ARTWORK_PAGE_SIZE } from '@/constants/artwork.constants';
import {
  artworkControllerFindPickerArtworksInfiniteOptions,
  artworkControllerFindPickerArtworksInfiniteQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import { Order } from '@/lib/api/types.gen';
import type { SortKey } from '@/types/artwork.types';
import {
  campaignPickerItems,
  campaignPickerQuery,
  nextCampaignPickerPage,
  useDropQueriesWhenDisabled,
  type CampaignPickerSort,
} from './useCampaignPicker';

interface UseCampaignArtworkListOptions {
  search: string;
  sort?: SortKey;
  enabled?: boolean;
}

function mapArtworkPickerSort(sort?: SortKey): CampaignPickerSort | undefined {
  if (sort === 'alphabetical_asc') return { orderBy: 'name', orderDirection: Order.ASC };
  if (sort === 'alphabetical_desc') return { orderBy: 'name', orderDirection: Order.DESC };
  if (sort === 'date_created') return { orderBy: 'createdAt', orderDirection: Order.DESC };
  return undefined;
}

export function useCampaignArtworkList({
  search,
  sort = 'none',
  enabled = true,
}: UseCampaignArtworkListOptions) {
  useDropQueriesWhenDisabled(artworkControllerFindPickerArtworksInfiniteQueryKey, enabled);

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      ...artworkControllerFindPickerArtworksInfiniteOptions({
        query: campaignPickerQuery(ARTWORK_PAGE_SIZE, search, mapArtworkPickerSort(sort)),
      }),
      enabled,
      initialPageParam: 1,
      getNextPageParam: nextCampaignPickerPage,
    });

  const artworks = useMemo(() => campaignPickerItems(data?.pages), [data]);

  return {
    artworks,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
