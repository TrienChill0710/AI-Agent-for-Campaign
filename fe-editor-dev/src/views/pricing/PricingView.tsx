'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import CancelPlanDialog from '@/components/pricing/CancelPlanDialog';
// Kept commented alongside its usage below — see the note at the render site.
// import PricingBillingHistory from '@/components/pricing/PricingBillingHistory';
import PricingBillingSummary from '@/components/pricing/PricingBillingSummary';
import PricingCostEstimator from '@/components/pricing/PricingCostEstimator';
import PricingPlanActions from '@/components/pricing/PricingPlanActions';
import PricingUsageSummaryCard from '@/components/pricing/PricingUsageSummaryCard';
import { useBillingActions } from '@/hooks/useBillingActions';
import { usePlanUsage } from '@/hooks/usePlanUsage';
import { estimateCost } from '@/utils/pricing-tier-math.util';
import { moneyToNumber, resolvePlanState } from '@/utils/pricing.util';

/**
 * Pricing screen: current-cycle usage, the subscribe/cancel actions, a cost
 * estimator, and the resulting monthly billing breakdown.
 *
 * The estimator starts at the merchant's real metered volume and can be
 * dragged to simulate a different one. Until it is, the billing panel shows
 * the settled charge from the API; once the volume diverges, it switches to a
 * clearly labelled estimate, so a simulation is never read as a bill.
 */
export default function PricingView() {
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const { usage, isLoading } = usePlanUsage();
  const { subscribe, cancel, isSubscribing, isCancelPending } = useBillingActions();

  // Simulated volume, seeded from the metered count. `null` means untouched —
  // distinct from a merchant who deliberately dragged the slider back to the
  // number the API reported, which is still their own simulation.
  const [simulatedItems, setSimulatedItems] = useState<number | null>(null);

  // Re-seed when the API reports a different metered volume (the first load, or
  // a refetch after subscribing) by dropping back to it, but leave a simulation
  // the merchant is mid-way through reading alone until the underlying number
  // actually moves.
  const meteredItems = usage.itemsInCycle;
  const lastMeteredItems = useRef(meteredItems);
  useEffect(() => {
    if (lastMeteredItems.current !== meteredItems) {
      lastMeteredItems.current = meteredItems;
      setSimulatedItems(null);
    }
  }, [meteredItems]);

  const totalItems = simulatedItems ?? meteredItems;
  // Drives the billing panel's switch from the settled charge to the estimate.
  const isEstimating = simulatedItems !== null;

  // Price the simulation against the API's live ladder and real base fee, so
  // the estimator can never quote rates that have drifted from what's charged.
  const estimate = useMemo(
    () => estimateCost(totalItems, usage.tiers, moneyToNumber(usage.currentBilling.basePlan)),
    [totalItems, usage.tiers, usage.currentBilling.basePlan],
  );
  const state = useMemo(() => resolvePlanState(usage), [usage]);

  // Closed from the mutation's success path, not synchronously here: closing it
  // on click would unmount the pending state before it could ever render, and
  // would claim the plan was cancelled before the API confirmed it. On failure
  // the dialog stays open with its button live again, so the merchant can retry
  // without reopening it.
  const handleConfirmCancel = () => cancel(() => setIsCancelDialogOpen(false));

  return (
    <div className='flex h-full flex-col bg-(--background-common-surface)'>
      <main className='min-h-0 flex-1 overflow-y-auto px-6 pt-3 pb-6'>
        <div className='flex flex-col items-center gap-10 pb-16'>
          <div className='flex flex-col items-center gap-6'>
            <PricingUsageSummaryCard usage={usage} />
            {/* Reserve the actions row's height while loading so an already-subscribed
                merchant never sees a "Subscribe" CTA flash before data arrives. */}
            <div className='flex min-h-10 items-center justify-center'>
              {!isLoading && (
                <PricingPlanActions
                  state={state}
                  usage={usage}
                  onSubscribe={subscribe}
                  onCancelRequest={() => setIsCancelDialogOpen(true)}
                  isSubscribing={isSubscribing}
                />
              )}
            </div>
          </div>

          <div className='flex w-full items-start justify-center gap-6 overflow-hidden rounded-(--radius-24) border border-(--border-neutral-light) bg-(--background-common-canvas)'>
            <PricingCostEstimator
              totalItems={totalItems}
              tiers={usage.tiers}
              onItemsChange={setSimulatedItems}
            />
            <PricingBillingSummary
              estimate={estimate}
              isEstimating={isEstimating}
              currentBilling={usage.currentBilling}
              isBillingLoading={isLoading}
            />
          </div>

          {/* Billing history is intentionally hidden, not removed: the section is
              expected back, so the component, its `useBillingHistory` hook, the
              `unwrapBillingHistoryPayload` helper and all three test suites stay
              in the tree and keep passing. Deleting them would mean rebuilding
              the envelope-unwrapping logic from scratch later.

              To restore: uncomment the import at the top of this file and the
              line below. Nothing else needs changing. */}
          {/* <PricingBillingHistory /> */}
        </div>
      </main>

      <CancelPlanDialog
        isOpen={isCancelDialogOpen}
        onClose={() => setIsCancelDialogOpen(false)}
        onConfirm={handleConfirmCancel}
        isPending={isCancelPending}
        cancelAt={usage.cancelAt}
      />
    </div>
  );
}
