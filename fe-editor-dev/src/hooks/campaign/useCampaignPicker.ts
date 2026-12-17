'use client';

import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useEffect } from 'react';
import type { OffsetPaginationDto } from '@/lib/api/types.gen';
import type { SelectionItem, SelectionItemSource } from '@/types/campaign.types';
import { nextPageParam } from '@/utils/pagination.util';

export interface CampaignPickerSort {
  orderBy: 'name' | 'createdAt';
  orderDirection: 'ASC' | 'DESC';
}

export interface CampaignPickerItem {
  id: number;
  name: string;
  thumbnail?: string | null;
  pages?: Array<{ id: number; name: string; thumbnail?: string | null }>;
}

interface CampaignPickerPage {
  data?: { data?: CampaignPickerItem[]; pagination?: OffsetPaginationDto };
}

export const campaignPickerQuery = (limit: number, search: string, sort?: CampaignPickerSort) => ({
  limit,
  search: search.trim() || undefined,
  ...sort,
});

export const nextCampaignPickerPage = (page: CampaignPickerPage) =>
  nextPageParam(page.data?.pagination);

export const campaignPickerItems = (
  pages: readonly CampaignPickerPage[] | undefined,
  source?: SelectionItemSource,
): SelectionItem[] =>
  (pages ?? [])
    .flatMap((page) => page.data?.data ?? [])
    .map((item) => ({
      id: String(item.id),
      title: item.name,
      thumbnail: item.thumbnail ?? undefined,
      ...(item.pages
        ? {
            pages: item.pages.map((page) => ({
              id: page.id,
              name: page.name,
              thumbnail: page.thumbnail ?? undefined,
            })),
          }
        : {}),
      ...(source ? { source } : {}),
    }));

export function useDropQueriesWhenDisabled(queryKey: () => QueryKey, enabled: boolean) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) queryClient.removeQueries({ queryKey: queryKey() });
  }, [enabled, queryClient, queryKey]);
}
