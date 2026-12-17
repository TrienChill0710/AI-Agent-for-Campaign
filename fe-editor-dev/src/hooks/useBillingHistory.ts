'use client';

import { useQuery } from '@tanstack/react-query';
import { billingControllerGetHistoryOptions } from '@/lib/api/@tanstack/react-query.gen';
import type { BillingHistoryItemResponseDto, OffsetPaginationDto } from '@/lib/api/types.gen';
import {
  type BillingHistoryData,
  unwrapBillingHistoryPayload,
} from '@/lib/billing/unwrap-billing-history-payload';
import type { PricingHistoryRow } from '@/types/pricing.types';
import { moneyToNumber } from '@/utils/pricing.util';

export interface UseBillingHistoryResult {
  readonly items: ReadonlyArray<PricingHistoryRow>;
  readonly totalRecords: number;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly refetch: () => void;
}

/**
 * Every field is defaulted: the payload reaching here has already been through
 * `unwrapBillingHistoryPayload`, whose item guard only checks for an `id`, so a
 * row can legitimately arrive missing the counts. They render straight into
 * `.toLocaleString()`, which throws on `undefined` and would take the whole
 * history table down with it.
 *
 * `moneyToNumber` rather than parsing `amount` directly: `cents` is the
 * authoritative field, and this keeps one money-reading rule across the app.
 */
function toRow(item: BillingHistoryItemResponseDto): PricingHistoryRow {
  return {
    id: item.id,
    periodStart: item.periodStart,
    periodEnd: item.periodEnd,
    itemsInCycle: item.itemsInCycle ?? 0,
    extraItems: item.extraItems ?? 0,
    totalCost: moneyToNumber(item.totalCost),
  };
}

/** Settled billing cycles, newest first, for the `/pricing` history section. */
export function useBillingHistory(page: number, limit: number): UseBillingHistoryResult {
  const { data, isLoading, isError, refetch } = useQuery({
    ...billingControllerGetHistoryOptions({ query: { page, limit } }),
    placeholderData: (previous) => previous,
  });

  const payload = unwrapBillingHistoryPayload(data?.data as BillingHistoryData);
  const items = payload.items.map(toRow);
  const rootPagination = (data as { pagination?: OffsetPaginationDto } | undefined)?.pagination;

  return {
    items,
    totalRecords: payload.pagination?.totalRecords ?? rootPagination?.totalRecords ?? 0,
    isLoading,
    isError,
    refetch,
  };
}
