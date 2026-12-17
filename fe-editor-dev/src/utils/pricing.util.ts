/**
 * Money formatting, tier labels, and plan-state resolution for the pricing
 * screen. The estimator's arithmetic lives in `pricing-tier-math.util.ts`.
 */
import dayjs from 'dayjs';
import { PlanState } from '@/enums/pricing.enum';
import type { PricingMoney, PricingPlanUsage } from '@/types/pricing.types';

/**
 * Whole-dollar display for the **estimator only**, e.g. `$77`. Rounds, so it
 * must never be used for amounts Shopify actually charged — see
 * `formatExactCurrency` for those.
 */
export function formatCurrency(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

/**
 * Exact two-decimal display for money the merchant was really billed, e.g.
 * `$39.80`. Rounding a settled invoice would put this app's number at odds
 * with the merchant's Shopify receipt — a dispute risk, not a cosmetic one.
 */
export function formatExactCurrency(amount: number): string {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Two-decimal display used for per-item rates, e.g. `$0.40`. */
export function formatUnitPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/**
 * Display string for money the API reported. `cents` is the authoritative
 * field, so it is preferred over the pre-formatted `amount` string, which is
 * only trusted as a fallback when `cents` is missing or non-finite.
 */
export function formatMoney(money: PricingMoney | undefined): string {
  if (!money) return formatExactCurrency(0);

  if (Number.isFinite(money.cents)) {
    return formatExactCurrency(money.cents / 100);
  }

  const parsed = Number(money.amount);
  return formatExactCurrency(Number.isFinite(parsed) ? parsed : 0);
}

/** Major-unit number for a money value, e.g. `3900` cents → `39`. */
export function moneyToNumber(money: PricingMoney | undefined): number {
  if (!money) return 0;
  if (Number.isFinite(money.cents)) return money.cents / 100;

  const parsed = Number(money.amount);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Rate-table label for a tier the API described, matching the copy the
 * hardcoded ladder used: a free leading tier reads `Free first N items`, a
 * bounded tier `101 – 1,000 items`, an unbounded one `10,001+ items`.
 */
export function buildTierLabel(
  from: number,
  to: number | null,
  isFree: boolean,
  unitPrice: number,
): string {
  const count = (value: number) => value.toLocaleString('en-US');

  if ((isFree || unitPrice === 0) && from <= 1 && to !== null) {
    return `Free first ${count(to)} items`;
  }
  if (to === null) return `${count(from)}+ items`;
  return `${count(from)} – ${count(to)} items`;
}

/**
 * Thousands-separated item count for the estimator field, e.g. `9,000,000`.
 *
 * Never clamped to the slider ceiling: the field states how many items were
 * actually metered, and capping it would under-report real usage to a merchant
 * whose volume ran past the track. Only the slider handle stops at the end.
 */
export function formatItemCount(items: number): string {
  const safe = Number.isFinite(items) ? Math.max(0, Math.trunc(items)) : 0;
  return safe.toLocaleString('en-US');
}

/**
 * Resolves the single UI state the pricing screen should show, from usage
 * flags that overlap (e.g. a frozen shop can also read `isActive`, a
 * cancelling shop is still active). The check order is load-bearing: an
 * overdue shop must never show as merely "on trial" or "on the plan" just
 * because it also happens to still carry those flags, so `isPaymentOverdue`
 * is checked first and `isCancelling` before `isActive`/`isTrial`.
 */
export function resolvePlanState(usage: PricingPlanUsage): PlanState {
  if (usage.isPaymentOverdue) return PlanState.OVERDUE;
  if (usage.isCancelling) return PlanState.CANCELLING;
  if (!usage.isActive) return PlanState.INACTIVE;
  if (usage.isOnTrial) return PlanState.TRIAL;
  return PlanState.ACTIVE;
}

/** Whole-days countdown copy, shared by the trial headline. */
function trialCountdown(trialDaysLeft: number): string {
  const days = Math.max(0, Math.trunc(trialDaysLeft));
  const unit = days === 1 ? 'day' : 'days';
  return `${days} ${unit} left`;
}

/**
 * Headline for the usage card, one per `PlanState`. `isPaymentOverdue` and
 * `isCancelling` are checked ahead of the trial/active read via
 * `resolvePlanState`, so this never mislabels a debt or wind-down state as a
 * normal trial or active plan.
 */
export function getPlanHeadline(
  usage: Pick<
    PricingPlanUsage,
    'isPaymentOverdue' | 'isCancelling' | 'isActive' | 'isOnTrial' | 'trialDaysLeft' | 'cancelAt'
  >,
): string {
  switch (resolvePlanState(usage as PricingPlanUsage)) {
    case PlanState.OVERDUE:
      return 'Update your payment to keep going';
    case PlanState.CANCELLING: {
      const endDate = usage.cancelAt
        ? dayjs(usage.cancelAt).format('MMM D, YYYY')
        : 'the end of your cycle';
      return `Your plan ends on ${endDate}`;
    }
    case PlanState.INACTIVE:
      return 'Choose your plan';
    case PlanState.TRIAL:
      return `You’re on trial (${trialCountdown(usage.trialDaysLeft)})`;
    case PlanState.ACTIVE:
      return 'You’re on the plan';
  }
}
