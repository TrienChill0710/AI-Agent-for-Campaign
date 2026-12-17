import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PricingUsageSummaryCard from '@/components/pricing/PricingUsageSummaryCard';
import { FALLBACK_PRICING_TIERS } from '@/constants/pricing.constant';
import { PricingPlanStatus } from '@/enums/pricing.enum';
import type { PricingPlanUsage } from '@/types/pricing.types';

const base: PricingPlanUsage = {
  planName: 'MakeIt',
  itemsInCycle: 100,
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
};

describe('PricingUsageSummaryCard', () => {
  it('counts down the trial in the heading', () => {
    render(<PricingUsageSummaryCard usage={{ ...base, isOnTrial: true, trialDaysLeft: 7 }} />);

    expect(
      screen.getByRole('heading', { name: 'You’re on trial (7 days left)' }),
    ).toBeInTheDocument();
  });

  it('hides the reset line when the API reported no reset date', () => {
    // `resetDate` is `''` in the pre-load fallback and whenever `resetAt` is
    // missing; a dangling "Reset items on" reads as a rendering fault.
    render(<PricingUsageSummaryCard usage={{ ...base, resetDate: '' }} />);

    expect(screen.queryByText(/Reset items on/)).not.toBeInTheDocument();
  });

  it('separates thousands in the free allowance suffix', () => {
    render(
      <PricingUsageSummaryCard usage={{ ...base, freeItemsUsed: 2_500, freeItemsLimit: 10_000 }} />,
    );

    expect(screen.getByText('/10,000')).toBeInTheDocument();
  });

  it('reads as the paid plan once the trial is over', () => {
    render(<PricingUsageSummaryCard usage={{ ...base, isOnTrial: false }} />);

    expect(screen.getByRole('heading', { name: 'You’re on the plan' })).toBeInTheDocument();
  });

  it('keeps reading as the paid plan after the free allowance runs out', () => {
    // Exhausting free items is a usage fact, not a plan state — the headline
    // must not react to it.
    render(<PricingUsageSummaryCard usage={{ ...base, freeItemsUsed: 100, extraItems: 25 }} />);

    expect(screen.getByRole('heading', { name: 'You’re on the plan' })).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();
  });

  it('flags the overdue payment when isPaymentOverdue is true', () => {
    render(<PricingUsageSummaryCard usage={{ ...base, isPaymentOverdue: true }} />);

    expect(screen.getByText('Payment overdue')).toBeInTheDocument();
  });

  it('shows the overdue badge even while on trial, since overdue takes priority', () => {
    render(
      <PricingUsageSummaryCard
        usage={{ ...base, isOnTrial: true, trialDaysLeft: 7, isPaymentOverdue: true }}
      />,
    );

    expect(screen.getByText('Payment overdue')).toBeInTheDocument();
  });

  it('hides the overdue badge for a normal paying shop (regression: badge must not key off !isOnTrial)', () => {
    render(
      <PricingUsageSummaryCard usage={{ ...base, isOnTrial: false, isPaymentOverdue: false }} />,
    );

    expect(screen.queryByText('Payment overdue')).not.toBeInTheDocument();
  });
});
