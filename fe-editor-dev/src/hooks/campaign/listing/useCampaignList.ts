'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CAMPAIGN_LIST_PAGE_SIZE } from '@/constants/campaign.constants';
import { campaignControllerFindAllOptions } from '@/lib/api/@tanstack/react-query.gen';
import type { CampaignCardDto } from '@/lib/api/types.gen';

interface UseCampaignListOptions {
  search: string;
  page: number;
}

const NO_CAMPAIGNS: CampaignCardDto[] = [];

export function useCampaignList({ search, page }: UseCampaignListOptions) {
  const { data, isLoading, isError, isPlaceholderData } = useQuery({
    ...campaignControllerFindAllOptions({
      query: { page, limit: CAMPAIGN_LIST_PAGE_SIZE, search: search || undefined },
    }),
    placeholderData: keepPreviousData,
  });

  return {
    campaigns: data?.data?.data ?? NO_CAMPAIGNS,
    pagination: data?.data?.pagination,
    hasCampaigns: data?.data?.hasCampaigns,
    isLoading,
    isError,
    isSearching: isPlaceholderData,
  };
}
