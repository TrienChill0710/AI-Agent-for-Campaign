'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { SHOPIFY_VARIANTS_PAGE_SIZE } from '@/constants/campaign.constants';
import { Campaigns } from '@/lib/api/sdk.gen';
import type { ShopifyProductVariantProductDto } from '@/lib/api/types.gen';
import { mergeProductVariantPages, toProductVariantsData } from '@/lib/campaign/shopifyProducts';
import type { ProductVariantsData } from '@/types/campaign.types';

const VARIANTS_STALE_MS = 5 * 60_000;
const EMPTY: Record<string, ProductVariantsData> = {};

export async function fetchProductVariants(
  legacyResourceIds: string[],
  signal?: AbortSignal,
): Promise<Record<string, ProductVariantsData>> {
  const pages: ShopifyProductVariantProductDto[][] = [];
  let after: string | undefined;
  do {
    const { data: response } = await Campaigns.campaignControllerGetShopifyProductVariants({
      query: { legacyResourceIds, first: SHOPIFY_VARIANTS_PAGE_SIZE, after },
      signal,
      throwOnError: true,
    });
    pages.push(response.data.products);
    const next = response.data.pageInfo.hasNextPage
      ? (response.data.pageInfo.endCursor ?? undefined)
      : undefined;
    after = next && next !== after ? next : undefined;
  } while (after);

  return Object.fromEntries(
    mergeProductVariantPages(pages).map((product) => [
      product.productGid,
      toProductVariantsData(product),
    ]),
  );
}

export function useShopifyProductVariants(legacyResourceIds: string[], enabled = true) {
  const ids = useMemo(() => [...new Set(legacyResourceIds)].sort(), [legacyResourceIds]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['campaign-shopify-variants', ids],
    queryFn: ({ signal }) => fetchProductVariants(ids, signal),
    enabled: enabled && ids.length > 0,
    staleTime: VARIANTS_STALE_MS,
  });

  return {
    variantsByProductId: data ?? EMPTY,
    isLoading,
    isError,
    refetch,
  };
}
