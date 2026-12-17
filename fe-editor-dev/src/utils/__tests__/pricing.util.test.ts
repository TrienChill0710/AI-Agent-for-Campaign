import { describe, expect, it } from 'vitest';
import { FALLBACK_PRICING_TIERS } from '@/constants/pricing.constant';
import { PlanState, PricingPlanStatus } from '@/enums/pricing.enum';
import type { PricingPlanUsage } from '@/types/pricing.types';
import {
  buildTierLabel,
  formatCurrency,
  formatExactCurrency,
  formatMoney,
  formatItemCount,
  formatUnitPrice,
  getPlanHeadline,
  moneyToNumber,
  resolvePlanState,
} from '@/utils/pricing.util';

/** Full usage fixture with sane defaults, overridable per test. */
function usageWith(overrides: Partial<PricingPlanUsage> = {}): PricingPlanUsage {
  return {
    planName: 'MakeIt',
    itemsInCycle: 0,
    trialItems: 0,
    freeItemsUsed: 0,
    freeItemsLimit: 100,
    extraItems: 0,
    resetDate: '09/11/2026',
    isPaymentOverdue: false,
    isOnTrial: false,
    trialDaysLeft: 0,
    trialLengthDays: 14,
    status: PricingPlanStatus.ACTIVE,
    isActive: true,
    isCancelling: false,
    cancelAt: null,
    currentBilling: {
      basePlan: { cents: 3900, amount: '39.00', currency: 'USD' },
      extraCost: { cents: 0, amount: '0.00', currency: 'USD' },
      totalCost: { cents: 3900, amount: '39.00', currency: 'USD' },
    },
    tiers: FALLBACK_PRICING_TIERS,
    ...overrides,
  };
}

/** Tier capacities: 100 free, 900 @ $0.40, 9,000 @ $0.20, remainder @ $0.10. */
describe('formatters', () => {
  it('renders whole-dollar amounts without decimals', () => {
    expect(formatCurrency(77)).toBe('$77');
    expect(formatCurrency(39)).toBe('$39');
  });

  it('rounds fractional totals to the nearest dollar', () => {
    expect(formatCurrency(38.6)).toBe('$39');
  });

  it('groups thousands in large totals', () => {
    expect(formatCurrency(1_234)).toBe('$1,234');
  });

  it('renders unit prices with two decimals', () => {
    expect(formatUnitPrice(0)).toBe('$0.00');
    expect(formatUnitPrice(0.4)).toBe('$0.40');
    expect(formatUnitPrice(0.1)).toBe('$0.10');
  });

  it('groups thousands in the item count', () => {
    expect(formatItemCount(12_345)).toBe('12,345');
  });

  it('reports a volume past the slider ceiling in full', () => {
    // The field states what was actually metered; clamping it to the track's
    // end would under-report a high-volume merchant's own usage back to them.
    expect(formatItemCount(250_000)).toBe('250,000');
  });

  it('falls back to zero on a non-finite or negative count', () => {
    expect(formatItemCount(Number.NaN)).toBe('0');
    expect(formatItemCount(-5)).toBe('0');
  });
});

describe('formatExactCurrency', () => {
  // Settled invoices must match the merchant's Shopify receipt to the cent —
  // rounding here is a billing-dispute risk, so these cases are load-bearing.
  it('keeps the cents on a real charge instead of rounding it', () => {
    expect(formatExactCurrency(39.8)).toBe('$39.80');
    expect(formatExactCurrency(39.04)).toBe('$39.04');
  });

  it('never collapses a small charge to zero', () => {
    expect(formatExactCurrency(0.4)).toBe('$0.40');
    expect(formatExactCurrency(0.01)).toBe('$0.01');
  });

  it('pads whole amounts to two decimals', () => {
    expect(formatExactCurrency(39)).toBe('$39.00');
    expect(formatExactCurrency(0)).toBe('$0.00');
  });

  it('groups thousands while keeping cents', () => {
    expect(formatExactCurrency(1_234.56)).toBe('$1,234.56');
  });
});

describe('resolvePlanState', () => {
  it('is overdue when payment is overdue, regardless of every other flag', () => {
    expect(
      resolvePlanState(usageWith({ isPaymentOverdue: true, isOnTrial: true, isActive: true })),
    ).toBe(PlanState.OVERDUE);
    expect(
      resolvePlanState(usageWith({ isPaymentOverdue: true, isCancelling: true, isActive: false })),
    ).toBe(PlanState.OVERDUE);
  });

  it('is cancelling when cancelling, even though the plan is still active', () => {
    expect(resolvePlanState(usageWith({ isCancelling: true, isActive: true }))).toBe(
      PlanState.CANCELLING,
    );
  });

  it('is inactive when not active and not cancelling or overdue', () => {
    expect(resolvePlanState(usageWith({ isActive: false }))).toBe(PlanState.INACTIVE);
  });

  it('is inactive even while isOnTrial is stale-true, since isActive is the source of truth', () => {
    expect(resolvePlanState(usageWith({ isActive: false, isOnTrial: true }))).toBe(
      PlanState.INACTIVE,
    );
  });

  it('is trial when active and on trial', () => {
    expect(resolvePlanState(usageWith({ isActive: true, isOnTrial: true }))).toBe(PlanState.TRIAL);
  });

  it('is active when active, not on trial, not cancelling, not overdue', () => {
    expect(resolvePlanState(usageWith())).toBe(PlanState.ACTIVE);
  });
});

describe('getPlanHeadline', () => {
  it('reads as overdue ahead of every other state', () => {
    // Distinct from the "Payment overdue" badge shown alongside it — the
    // headline and badge must not repeat the same text.
    expect(getPlanHeadline(usageWith({ isPaymentOverdue: true, isOnTrial: true }))).toBe(
      'Update your payment to keep going',
    );
  });

  it('shows the cancellation end date', () => {
    expect(
      getPlanHeadline(usageWith({ isCancelling: true, cancelAt: '2026-09-30T00:00:00.000Z' })),
    ).toBe('Your plan ends on Sep 30, 2026');
  });

  it('falls back to generic copy when cancelling with no cancelAt', () => {
    expect(getPlanHeadline(usageWith({ isCancelling: true, cancelAt: null }))).toBe(
      'Your plan ends on the end of your cycle',
    );
  });

  it('prompts to choose a plan once inactive', () => {
    expect(getPlanHeadline(usageWith({ isActive: false }))).toBe('Choose your plan');
  });

  it('counts down the remaining trial days', () => {
    expect(getPlanHeadline(usageWith({ isOnTrial: true, trialDaysLeft: 7 }))).toBe(
      'You’re on trial (7 days left)',
    );
  });

  it('uses the singular unit on the final day', () => {
    expect(getPlanHeadline(usageWith({ isOnTrial: true, trialDaysLeft: 1 }))).toBe(
      'You’re on trial (1 day left)',
    );
  });

  it('reads as the paid plan once the trial ends', () => {
    expect(getPlanHeadline(usageWith({ isOnTrial: false, trialDaysLeft: 0 }))).toBe(
      'You’re on the plan',
    );
  });

  it('ignores a stale day count once off trial', () => {
    expect(getPlanHeadline(usageWith({ isOnTrial: false, trialDaysLeft: 5 }))).toBe(
      'You’re on the plan',
    );
  });

  it('never counts below zero days', () => {
    expect(getPlanHeadline(usageWith({ isOnTrial: true, trialDaysLeft: -3 }))).toBe(
      'You’re on trial (0 days left)',
    );
  });

  it('truncates a fractional day count', () => {
    expect(getPlanHeadline(usageWith({ isOnTrial: true, trialDaysLeft: 2.8 }))).toBe(
      'You’re on trial (2 days left)',
    );
  });
});

describe('formatMoney', () => {
  it('formats from cents, the authoritative field', () => {
    expect(formatMoney({ cents: 3900, amount: '39.00', currency: 'USD' })).toBe('$39.00');
    expect(formatMoney({ cents: 0, amount: '0.00', currency: 'USD' })).toBe('$0.00');
  });

  it('keeps exact cents rather than rounding to whole dollars', () => {
    // A settled charge shown as `$39` would disagree with the Shopify receipt.
    expect(formatMoney({ cents: 3980, amount: '39.80', currency: 'USD' })).toBe('$39.80');
  });

  it('groups thousands', () => {
    expect(formatMoney({ cents: 123_456, amount: '1234.56', currency: 'USD' })).toBe('$1,234.56');
  });

  it('falls back to the amount string when cents is unusable', () => {
    expect(formatMoney({ cents: Number.NaN, amount: '12.34', currency: 'USD' })).toBe('$12.34');
  });

  it('renders zero rather than NaN for missing or malformed money', () => {
    expect(formatMoney(undefined)).toBe('$0.00');
    expect(formatMoney({ cents: Number.NaN, amount: 'oops', currency: 'USD' })).toBe('$0.00');
  });
});

describe('moneyToNumber', () => {
  it('converts minor units to major', () => {
    expect(moneyToNumber({ cents: 3900, amount: '39.00', currency: 'USD' })).toBe(39);
    expect(moneyToNumber({ cents: 40, amount: '0.40', currency: 'USD' })).toBe(0.4);
  });

  it('defaults to zero for missing or malformed money', () => {
    expect(moneyToNumber(undefined)).toBe(0);
    expect(moneyToNumber({ cents: Number.NaN, amount: 'oops', currency: 'USD' })).toBe(0);
  });
});

describe('buildTierLabel', () => {
  it('labels the free leading tier by its allowance', () => {
    expect(buildTierLabel(1, 100, true, 0)).toBe('Free first 100 items');
  });

  it('labels a bounded paid tier as a range', () => {
    expect(buildTierLabel(101, 1_000, false, 0.4)).toBe('101 – 1,000 items');
  });

  it('labels the unbounded final tier open-ended', () => {
    expect(buildTierLabel(10_001, null, false, 0.1)).toBe('10,001+ items');
  });

  it('does not treat a mid-ladder free tier as the leading one', () => {
    expect(buildTierLabel(101, 500, true, 0)).toBe('101 – 500 items');
  });
});
