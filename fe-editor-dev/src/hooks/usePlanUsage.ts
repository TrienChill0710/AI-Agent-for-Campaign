'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import {
  FALLBACK_BASE_PLAN_PRICE,
  FALLBACK_FREE_ITEMS_LIMIT,
  FALLBACK_PRICING_TIERS,
} from '@/constants/pricing.constant';
import { PricingPlanStatus } from '@/enums/pricing.enum';
import { billingControllerGetSummaryOptions } from '@/lib/api/@tanstack/react-query.gen';
import type { BillingSummaryResponseDto, PricingTierResponseDto } from '@/lib/api/types.gen';
import type { PricingCurrentBilling, PricingPlanUsage, PricingTier } from '@/types/pricing.types';
import { buildTierLabel, moneyToNumber } from '@/utils/pricing.util';

export interface PlanUsage {
  readonly usage: PricingPlanUsage;
  /** True while the shop is still inside its introductory trial. */
  readonly isOnTrial: boolean;
  /**
   * True once the trial has ended — the point at which upgrading becomes the
   * relevant action, so the nav swaps its `Free` label for the Upgrade CTA.
   */
  readonly shouldPromptUpgrade: boolean;
  /** True once the free item allowance is fully consumed. */
  readonly hasExhaustedFreeItems: boolean;
  readonly isLoading: boolean;
  /** True once the summary fetch has failed. Callers should fail open, not lock. */
  readonly isError: boolean;
}

/**
 * Neutral usage shown while the summary hasn't loaded yet (or failed to).
 * Every numeric field is `0` and every flag is the least disruptive value —
 * gating and the UI must never crash or lock a paying merchant out over this.
 */
const FALLBACK_BILLING: PricingCurrentBilling = {
  basePlan: {
    cents: FALLBACK_BASE_PLAN_PRICE * 100,
    amount: FALLBACK_BASE_PLAN_PRICE.toFixed(2),
    currency: 'USD',
  },
  extraCost: { cents: 0, amount: '0.00', currency: 'USD' },
  totalCost: {
    cents: FALLBACK_BASE_PLAN_PRICE * 100,
    amount: FALLBACK_BASE_PLAN_PRICE.toFixed(2),
    currency: 'USD',
  },
};

const FALLBACK_USAGE: PricingPlanUsage = {
  planName: '',
  itemsInCycle: 0,
  trialItems: 0,
  freeItemsUsed: 0,
  freeItemsLimit: FALLBACK_FREE_ITEMS_LIMIT,
  extraItems: 0,
  resetDate: '',
  isPaymentOverdue: false,
  isOnTrial: false,
  trialDaysLeft: 0,
  trialLengthDays: 0,
  status: PricingPlanStatus.ACTIVE,
  isActive: true,
  isCancelling: false,
  cancelAt: null,
  currentBilling: FALLBACK_BILLING,
  tiers: FALLBACK_PRICING_TIERS,
};

/**
 * Maps the API's tier ladder into the UI shape, deriving the display label the
 * DTO doesn't carry. Returns the bundled constants when the API sends no tiers,
 * so the estimator always has rates to price against.
 */
function mapTiers(dtoTiers: Array<PricingTierResponseDto> | undefined): ReadonlyArray<PricingTier> {
  if (!dtoTiers?.length) return FALLBACK_PRICING_TIERS;

  return dtoTiers.map((tier) => {
    const to = tier.to ?? null;
    const unitPrice = moneyToNumber(tier.unitPrice);

    return {
      from: tier.from,
      to,
      unitPrice,
      label: buildTierLabel(tier.from, to, tier.isFree, unitPrice),
    };
  });
}

/**
 * Maps the billing summary DTO to the shape the UI consumes, formatting dates
 * and defaulting every field so a partial/malformed payload never produces
 * `NaN` or `undefined` on screen.
 */
export function mapSummaryToPlanUsage(
  dto: BillingSummaryResponseDto | undefined,
): PricingPlanUsage {
  if (!dto) return FALLBACK_USAGE;

  const resetAt = dto.usage?.resetAt;

  return {
    planName: dto.planName ?? '',
    itemsInCycle: dto.usage?.itemsInCycle ?? 0,
    trialItems: dto.usage?.trialItems ?? 0,
    freeItemsUsed: dto.usage?.freeItemsUsed ?? 0,
    freeItemsLimit: dto.usage?.freeItemLimit ?? FALLBACK_FREE_ITEMS_LIMIT,
    extraItems: dto.usage?.extraItems ?? 0,
    resetDate: resetAt ? dayjs(resetAt).format('MM/DD/YYYY') : '',
    isPaymentOverdue: dto.isPaymentOverdue ?? false,
    isOnTrial: dto.isTrial ?? false,
    trialDaysLeft: dto.trialDaysLeft ?? 0,
    trialLengthDays: dto.trialLengthDays ?? 0,
    // The DTO's `status` is a string-literal union whose members match
    // `PricingPlanStatus` one-for-one; this is the single API boundary where
    // that equivalence is asserted, so every consumer downstream stays typed.
    status: (dto.status as PricingPlanStatus) ?? PricingPlanStatus.ACTIVE,
    isActive: dto.isActive ?? true,
    isCancelling: dto.isCancelling ?? false,
    cancelAt: dto.cancelAt ?? null,
    currentBilling: {
      basePlan: dto.billing?.basePlan ?? FALLBACK_BILLING.basePlan,
      extraCost: dto.billing?.extraCost ?? FALLBACK_BILLING.extraCost,
      totalCost: dto.billing?.totalCost ?? FALLBACK_BILLING.totalCost,
    },
    tiers: mapTiers(dto.tiers),
  };
}

/**
 * Current billing-cycle usage for the signed-in shop.
 *
 * This is the single seam the app reads billing state through — `TopNavigation`,
 * `PricingView`, and feature gating all consume this hook, not the API directly.
 */
export function usePlanUsage(): PlanUsage {
  const { data, isLoading, isError } = useQuery({
    ...billingControllerGetSummaryOptions(),
    refetchOnMount: 'always',
  });

  const dto = data?.data;

  const usage = useMemo(() => mapSummaryToPlanUsage(dto), [dto]);

  return {
    usage,
    isOnTrial: usage.isOnTrial,
    // Gated on `isLoading`: the fallback usage reads `isOnTrial: false`, so
    // without this a trialing merchant is told to upgrade on every first paint
    // and the nav's "Free" label flickers out and back on each mount (the
    // summary refetches on mount by design). Never prompt over missing data.
    shouldPromptUpgrade: !isLoading && !usage.isOnTrial,
    hasExhaustedFreeItems: usage.freeItemsUsed >= usage.freeItemsLimit,
    isLoading,
    isError,
  };
}
