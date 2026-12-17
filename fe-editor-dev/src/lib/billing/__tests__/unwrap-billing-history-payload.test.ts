import { describe, expect, it } from 'vitest';
import type { BillingHistoryItemResponseDto } from '@/lib/api/types.gen';
import {
  type BillingHistoryData,
  unwrapBillingHistoryPayload,
} from '@/lib/billing/unwrap-billing-history-payload';

const item = (id: number): BillingHistoryItemResponseDto => ({
  id,
  periodStart: '2026-08-01',
  periodEnd: '2026-08-31',
  itemsInCycle: 10,
  trialItems: 0,
  freeItems: 5,
  extraItems: 5,
  basePlan: { cents: 900, amount: '9.00', currency: 'USD' },
  extraCost: { cents: 100, amount: '1.00', currency: 'USD' },
  totalCost: { cents: 1000, amount: '10.00', currency: 'USD' },
});

const pagination = {
  limit: 10,
  currentPage: 1,
  nextPage: 2,
  previousPage: 0,
  totalRecords: 42,
  totalPages: 5,
};

describe('unwrapBillingHistoryPayload', () => {
  // The shape the live API actually returns — assuming otherwise crashed
  // /pricing with "page.flatMap is not a function".
  it('unwraps a single envelope object and takes its pagination', () => {
    const data = { data: [item(1), item(2)], pagination } as unknown as BillingHistoryData;

    const result = unwrapBillingHistoryPayload(data);

    expect(result.items.map((i) => i.id)).toEqual([1, 2]);
    expect(result.pagination?.totalRecords).toBe(42);
  });

  it('flattens an array of envelopes, the shape the OpenAPI schema declares', () => {
    const data = [
      { data: [item(1)] },
      { data: [item(2), item(3)] },
    ] as unknown as BillingHistoryData;

    expect(unwrapBillingHistoryPayload(data).items.map((i) => i.id)).toEqual([1, 2, 3]);
  });

  it('passes through a flat array of items', () => {
    const data = [item(1), item(2)] as unknown as BillingHistoryData;

    expect(unwrapBillingHistoryPayload(data).items.map((i) => i.id)).toEqual([1, 2]);
  });

  it('returns an empty list for undefined, and for an envelope with no data', () => {
    expect(unwrapBillingHistoryPayload(undefined).items).toEqual([]);
    expect(unwrapBillingHistoryPayload({} as BillingHistoryData).items).toEqual([]);
  });

  it('skips entries that are neither an item nor an envelope', () => {
    const data = [null, item(1), 'junk'] as unknown as BillingHistoryData;

    expect(unwrapBillingHistoryPayload(data).items.map((i) => i.id)).toEqual([1]);
  });
});
