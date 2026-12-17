import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import PricingPlanActions from '@/components/pricing/PricingPlanActions';
import { FALLBACK_PRICING_TIERS } from '@/constants/pricing.constant';
import { PlanState, PricingPlanStatus } from '@/enums/pricing.enum';
import type { PricingPlanUsage } from '@/types/pricing.types';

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

function renderActions(state: PlanState, usageOverrides: Partial<PricingPlanUsage> = {}) {
  const onSubscribe = vi.fn();
  const onCancelRequest = vi.fn();
  render(
    <PricingPlanActions
      state={state}
      usage={usageWith(usageOverrides)}
      onSubscribe={onSubscribe}
      onCancelRequest={onCancelRequest}
      isSubscribing={false}
    />,
  );
  return { onSubscribe, onCancelRequest };
}

describe('PricingPlanActions', () => {
  it('shows the payment CTA for the overdue state', () => {
    renderActions(PlanState.OVERDUE);
    expect(screen.getByRole('button', { name: 'Update payment on Shopify' })).toBeInTheDocument();
  });

  it('shows Resubscribe and the cancel date for the cancelling state', () => {
    renderActions(PlanState.CANCELLING, { cancelAt: '2026-09-30T00:00:00.000Z' });
    expect(screen.getByRole('button', { name: 'Resubscribe' })).toBeInTheDocument();
    expect(screen.getByText(/Sep 30, 2026/)).toBeInTheDocument();
  });

  it('shows Subscribe and advertises the trial for the inactive state', () => {
    renderActions(PlanState.INACTIVE, { trialLengthDays: 14 });
    expect(screen.getByRole('button', { name: 'Subscribe' })).toBeInTheDocument();
    expect(screen.getByText(/14-day free trial/)).toBeInTheDocument();
  });

  it('omits the trial line when trialLengthDays is 0', () => {
    renderActions(PlanState.INACTIVE, { trialLengthDays: 0 });
    expect(screen.queryByText(/free trial/)).not.toBeInTheDocument();
  });

  it('shows only Cancel plan for the trial state', () => {
    renderActions(PlanState.TRIAL);
    // A trial is already a subscription: offering "Subscribe now" alongside it
    // sent merchants to Shopify to buy a plan they were already on.
    expect(screen.queryByRole('button', { name: /Subscribe/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel plan' })).toBeInTheDocument();
  });

  it('shows only Cancel plan for the active state', () => {
    renderActions(PlanState.ACTIVE);
    expect(screen.queryByRole('button', { name: /Subscribe/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel plan' })).toBeInTheDocument();
  });

  it('fires onSubscribe exactly once when the subscribe CTA is pressed', async () => {
    const user = userEvent.setup();
    const { onSubscribe } = renderActions(PlanState.INACTIVE);

    await user.click(screen.getByRole('button', { name: 'Subscribe' }));

    expect(onSubscribe).toHaveBeenCalledTimes(1);
  });

  it('fires onCancelRequest when Cancel plan is pressed', async () => {
    const user = userEvent.setup();
    const { onCancelRequest } = renderActions(PlanState.ACTIVE);

    await user.click(screen.getByRole('button', { name: 'Cancel plan' }));

    expect(onCancelRequest).toHaveBeenCalledTimes(1);
  });

  it('still lets a merchant on trial cancel', async () => {
    // Removing "Subscribe now" from the trial state must not take the cancel
    // action with it — it is the only action that state has left.
    const user = userEvent.setup();
    const { onCancelRequest } = renderActions(PlanState.TRIAL);

    await user.click(screen.getByRole('button', { name: 'Cancel plan' }));

    expect(onCancelRequest).toHaveBeenCalledTimes(1);
  });

  it('disables the subscribe CTA and shows a pending label while subscribing', () => {
    render(
      <PricingPlanActions
        state={PlanState.INACTIVE}
        usage={usageWith()}
        onSubscribe={vi.fn()}
        onCancelRequest={vi.fn()}
        isSubscribing={true}
      />,
    );

    const button = screen.getByRole('button', { name: 'Redirecting…' });
    expect(button).toBeInTheDocument();
    expect(button).toBeDisabled();
  });
});
