'use client';

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { SHOPIFY_PRODUCTS_PAGE_SIZE } from '@/constants/campaign.constants';
import { Campaigns } from '@/lib/api/sdk.gen';
import type { ShopifyProductListDto, ShopifyProductSort } from '@/lib/api/types.gen';
import { toCampaignProduct } from '@/lib/campaign/shopifyProducts';
import type { CampaignProduct, ProductStatus } from '@/types/campaign.types';

interface UseShopifyProductsOptions {
  enabled: boolean;
  search: string;
  status: ProductStatus | null;
  sort: ShopifyProductSort;
  campaignId: number | null;
}

export function useShopifyProducts({
  enabled,
  search,
  status,
  sort,
  campaignId,
}: UseShopifyProductsOptions) {
  const trimmedSearch = search.trim();

  const {
    data,
    isLoading,
    isError,
    isPlaceholderData,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: [
      'campaign-shopify-products',
      { search: trimmedSearch, status: status ?? 'all', sort, campaignId },
    ],
    queryFn: async ({ pageParam, signal }): Promise<ShopifyProductListDto> => {
      const { data: response } = await Campaigns.campaignControllerGetShopifyProducts({
        query: {
          first: SHOPIFY_PRODUCTS_PAGE_SIZE,
          after: pageParam ?? undefined,
          status: status ?? 'all',
          sort,
          search: trimmedSearch || undefined,
          campaignId: campaignId ?? undefined,
        },
        signal,
        throwOnError: true,
      });
      return response.data;
    },
    enabled,
    initialPageParam: null as string | null,
    placeholderData: keepPreviousData,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNextPage ? lastPage.pageInfo.endCursor : undefined,
  });

  const products = useMemo<CampaignProduct[]>(
    () => (data?.pages ?? []).flatMap((page) => page.products.map(toCampaignProduct)),
    [data],
  );

  return {
    products,
    isLoading,
    isError,
    isRefreshing: isPlaceholderData,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    fetchNextPage,
    refetch,
  };
}
