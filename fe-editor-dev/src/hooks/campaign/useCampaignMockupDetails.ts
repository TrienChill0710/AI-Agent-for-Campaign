'use client';

import { type QueryClient, type UseQueryResult, useQueries } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { mockupControllerFindOneOptions } from '@/lib/api/@tanstack/react-query.gen';
import type { MockupResponseDto } from '@/lib/api/types.gen';
import {
  mapMockupImageTransform,
  mapPrintAreaResponse,
} from '@makeit-pod/core/mockup/serialization/mockupResponseMappers';
import type { CampaignMockupDetail, SelectionItem } from '@/types/campaign.types';

/** The steps mount this hook more than once (step 3, the page preview): reuse the fetch. */
const MOCKUP_DETAIL_STALE_MS = 5 * 60_000;

const toMockupNumericId = (item: SelectionItem) => {
  if (item.source === 'upload') return null;
  const parsed = Number.parseInt(item.id, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export const toCampaignMockupDetail = (mockup: MockupResponseDto): CampaignMockupDetail => ({
  printAreas: (mockup.printAreas ?? []).map(mapPrintAreaResponse),
  imageTransform: mapMockupImageTransform(mockup.mockupProductImages?.[0]),
});

export async function fetchCampaignMockupDetail(
  queryClient: QueryClient,
  mockupId: number,
): Promise<CampaignMockupDetail> {
  const response = await queryClient.fetchQuery({
    ...mockupControllerFindOneOptions({ path: { id: mockupId } }),
    staleTime: MOCKUP_DETAIL_STALE_MS,
  });
  return toCampaignMockupDetail(response.data);
}

export function useCampaignMockupDetails(mockups: SelectionItem[]) {
  const mockupIds = useMemo(
    () =>
      mockups
        .map((item) => ({ key: item.id, id: toMockupNumericId(item) }))
        .filter((entry): entry is { key: string; id: number } => entry.id !== null),
    [mockups],
  );

  const combine = useCallback(
    (results: UseQueryResult<unknown>[]) => {
      const detailsByMockupId: Record<string, CampaignMockupDetail> = {};
      const pendingByMockupId: Record<string, boolean> = {};
      const errorByMockupId: Record<string, boolean> = {};
      const refetchByMockupId: Record<string, () => void> = {};

      results.forEach((result, index) => {
        const key = mockupIds[index]?.key;
        if (!key) return;

        pendingByMockupId[key] = result.isLoading;
        errorByMockupId[key] = result.isError;
        refetchByMockupId[key] = () => void result.refetch();

        const mockup = (result.data as { data?: MockupResponseDto } | undefined)?.data;
        if (!mockup) return;

        detailsByMockupId[key] = toCampaignMockupDetail(mockup);
      });

      return { detailsByMockupId, pendingByMockupId, errorByMockupId, refetchByMockupId };
    },
    [mockupIds],
  );

  return useQueries({
    queries: mockupIds.map((entry) => ({
      ...mockupControllerFindOneOptions({ path: { id: entry.id } }),
      staleTime: MOCKUP_DETAIL_STALE_MS,
    })),
    combine,
  });
}
