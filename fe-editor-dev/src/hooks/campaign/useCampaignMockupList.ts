'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { CAMPAIGN_MOCKUP_PAGE_SIZE } from '@/constants/campaign.constants';
import {
  mockupControllerFindPickerMockupsInfiniteOptions,
  mockupControllerFindPickerMockupsInfiniteQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import { Order } from '@/lib/api/types.gen';
import type { CampaignMockupSort } from '@/types/campaign.types';
import {
  campaignPickerItems,
  campaignPickerQuery,
  nextCampaignPickerPage,
  useDropQueriesWhenDisabled,
  type CampaignPickerSort,
} from './useCampaignPicker';

interface UseCampaignMockupListOptions {
  search: string;
  sort?: CampaignMockupSort;
  enabled?: boolean;
}

function mapMockupPickerSort(sort?: CampaignMockupSort): CampaignPickerSort | undefined {
  if (sort === 'name_a_to_z') return { orderBy: 'name', orderDirection: Order.ASC };
  if (sort === 'name_z_to_a') return { orderBy: 'name', orderDirection: Order.DESC };
  if (sort === 'updated_at_asc') return { orderBy: 'createdAt', orderDirection: Order.DESC };
  return undefined;
}

export function useCampaignMockupList({
  search,
  sort,
  enabled = true,
}: UseCampaignMockupListOptions) {
  useDropQueriesWhenDisabled(mockupControllerFindPickerMockupsInfiniteQueryKey, enabled);

  const { data, isLoading, isError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      ...mockupControllerFindPickerMockupsInfiniteOptions({
        query: campaignPickerQuery(CAMPAIGN_MOCKUP_PAGE_SIZE, search, mapMockupPickerSort(sort)),
      }),
      enabled,
      initialPageParam: 1,
      getNextPageParam: nextCampaignPickerPage,
    });

  const mockups = useMemo(() => campaignPickerItems(data?.pages, 'library'), [data]);

  return {
    mockups,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
