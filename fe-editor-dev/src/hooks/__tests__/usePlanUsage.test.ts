import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { BillingSummaryResponseDto } from '@/lib/api/types.gen';

const { billingControllerGetSummary } = vi.hoisted(() => ({
  billingControllerGetSummary: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  Billing: { billingControllerGetSummary },
}));

const { usePlanUsage } = await import('@/hooks/usePlanUsage');

/** Summary DTO at a given point in the free allowance. */
function summaryAt(
  freeItemsUsed: number,
  overrides: Partial<BillingSummaryResponseDto> & {
    freeItemsLimit?: number;
  } = {},
): BillingSummaryResponseDto {
  const { freeItemsLimit = 100, ...rest } = overrides;
  return {
    planName: 'MakeIt',
    status: 'active',
    isTrial: false,
    trialLengthDays: 14,
    trialEndsAt: null,
    trialDaysLeft: 0,
    isPaymentOverdue: false,
    isActive: true,
    isCancelling: false,
    cancelAt: null,
    usage: {
      itemsInCycle: freeItemsUsed,
      trialItems: 0,
      freeItemsUsed,
      freeItemLimit: freeItemsLimit,
      extraItems: Math.max(0, freeItemsUsed - freeItemsLimit),
      resetAt: '2026-09-11T00:00:00.000Z',
    },
    billing: {
      basePlan: { cents: 3900, amount: '39.00', currency: 'USD' },
      extraCost: { cents: 0, amount: '0.00', currency: 'USD' },
      totalCost: { cents: 3900, amount: '39.00', currency: 'USD' },
    },
    tiers: [],
    ...rest,
  };
}

function renderPlanUsage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => usePlanUsage(), {
    wrapper: ({ children }) =>
      React.createElement(QueryClientProvider, { client: queryClient }, children),
  });
}

describe('usePlanUsage', () => {
  it.each([
    [0, false],
    [1, false],
    [99, false],
    [100, true],
    [101, true],
  ])('with %i free items used, exhausted = %s', async (used, expected) => {
    billingControllerGetSummary.mockResolvedValue({ data: { data: summaryAt(used) } });

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.hasExhaustedFreeItems).toBe(expected);
  });

  it('returns the mapped usage snapshot to callers', async () => {
    billingControllerGetSummary.mockResolvedValue({ data: { data: summaryAt(42) } });

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.usage.freeItemsUsed).toBe(42));
    expect(result.current.usage.freeItemsLimit).toBe(100);
    expect(result.current.usage.resetDate).toBe('09/11/2026');
  });

  it('holds back the upgrade prompt while the trial runs', async () => {
    billingControllerGetSummary.mockResolvedValue({
      data: { data: summaryAt(0, { isTrial: true, trialDaysLeft: 7 }) },
    });

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.isOnTrial).toBe(true));
    expect(result.current.shouldPromptUpgrade).toBe(false);
  });

  it('prompts for an upgrade once the trial has ended', async () => {
    billingControllerGetSummary.mockResolvedValue({
      data: { data: summaryAt(0, { isTrial: false }) },
    });

    const { result } = renderPlanUsage();

    // Wait on `isLoading`, not `isOnTrial`: the fallback usage already reads
    // `isOnTrial: false` while loading, so that would settle immediately and
    // assert before the real answer has arrived.
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isOnTrial).toBe(false);
    expect(result.current.shouldPromptUpgrade).toBe(true);
  });

  it('never prompts for an upgrade while the summary is still loading', async () => {
    // Regression: the fallback usage reads `isOnTrial: false`, so deriving the
    // prompt from that alone told every trialing merchant to upgrade on first
    // paint — the nav's "Free" label flickered out and back on every mount.
    billingControllerGetSummary.mockResolvedValue({
      data: { data: summaryAt(0, { isTrial: true, trialDaysLeft: 7 }) },
    });

    const { result } = renderPlanUsage();

    // Before the query resolves: loading, and the prompt must stay off.
    expect(result.current.isLoading).toBe(true);
    expect(result.current.shouldPromptUpgrade).toBe(false);

    // After it resolves it stays off, because the shop really is on trial —
    // so the label never flickers in either direction.
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.shouldPromptUpgrade).toBe(false);
  });

  it('keeps the upgrade prompt tied to the trial, not the item count', async () => {
    // A shop can burn through its free items while still on trial; the nav
    // should keep reading as free until the trial itself expires.
    billingControllerGetSummary.mockResolvedValue({
      data: { data: summaryAt(100, { isTrial: true, trialDaysLeft: 2 }) },
    });

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.hasExhaustedFreeItems).toBe(true));
    expect(result.current.shouldPromptUpgrade).toBe(false);
  });

  it('maps the subscription-state flags used for gating', async () => {
    billingControllerGetSummary.mockResolvedValue({
      data: {
        data: summaryAt(0, {
          isActive: false,
          isCancelling: true,
          cancelAt: '2026-09-30T00:00:00.000Z',
          status: 'cancelled',
        }),
      },
    });

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.usage.isActive).toBe(false));
    expect(result.current.usage.isCancelling).toBe(true);
    expect(result.current.usage.cancelAt).toBe('2026-09-30T00:00:00.000Z');
    expect(result.current.usage.status).toBe('cancelled');
  });

  it('falls back to a neutral, non-blocking usage when the summary fetch fails', async () => {
    billingControllerGetSummary.mockRejectedValue(new Error('network error'));

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.isError).toBe(true));
    // Fail open: an errored summary must never read as inactive/locked.
    expect(result.current.usage.isActive).toBe(true);
    expect(result.current.usage.isCancelling).toBe(false);
  });

  it('maps the plan name and trial item count', async () => {
    billingControllerGetSummary.mockResolvedValue({
      data: { data: summaryAt(5, { planName: 'MakeIt Pro' }) },
    });

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.usage.planName).toBe('MakeIt Pro'));
    expect(result.current.usage.trialItems).toBe(0);
  });

  it('maps the current billing figures the merchant is charged', async () => {
    billingControllerGetSummary.mockResolvedValue({
      data: {
        data: summaryAt(150, {
          billing: {
            basePlan: { cents: 3900, amount: '39.00', currency: 'USD' },
            extraCost: { cents: 2000, amount: '20.00', currency: 'USD' },
            totalCost: { cents: 5900, amount: '59.00', currency: 'USD' },
          },
        }),
      },
    });

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.usage.currentBilling.totalCost.cents).toBe(5900));
    expect(result.current.usage.currentBilling.extraCost.amount).toBe('20.00');
  });

  it('maps the API rate ladder, deriving each tier label', async () => {
    billingControllerGetSummary.mockResolvedValue({
      data: {
        data: summaryAt(0, {
          tiers: [
            {
              from: 1,
              to: 100,
              unitPrice: { cents: 0, amount: '0.00', currency: 'USD' },
              isFree: true,
            },
            {
              from: 101,
              to: 1000,
              unitPrice: { cents: 40, amount: '0.40', currency: 'USD' },
              isFree: false,
            },
            {
              from: 10001,
              to: null,
              unitPrice: { cents: 10, amount: '0.10', currency: 'USD' },
              isFree: false,
            },
          ],
        }),
      },
    });

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.usage.tiers).toHaveLength(3));
    expect(result.current.usage.tiers.map((tier) => tier.label)).toEqual([
      'Free first 100 items',
      '101 – 1,000 items',
      '10,001+ items',
    ]);
    // Cents are the authoritative field, so rates arrive in major units.
    expect(result.current.usage.tiers[1].unitPrice).toBe(0.4);
    expect(result.current.usage.tiers[2].to).toBeNull();
  });

  it('falls back to the bundled ladder when the API sends no tiers', async () => {
    billingControllerGetSummary.mockResolvedValue({
      data: { data: summaryAt(0, { tiers: [] }) },
    });

    const { result } = renderPlanUsage();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    // The estimator must always have rates to price against.
    expect(result.current.usage.tiers.length).toBeGreaterThan(0);
  });
});
