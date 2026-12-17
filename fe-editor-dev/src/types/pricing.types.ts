import type { PricingPlanStatus } from '@/enums/pricing.enum';

/** One step of the progressive (marginal) item-pricing ladder. */
export interface PricingTier {
  /** First item number that falls into this tier (1-based, inclusive). */
  readonly from: number;
  /** Last item number in this tier, inclusive. `null` means unbounded. */
  readonly to: number | null;
  /** Price charged per item inside this tier, in USD. */
  readonly unitPrice: number;
  /** Human label shown in the rate table, e.g. `101 – 1,000 items`. */
  readonly label: string;
}

/** Money as the API reports it: exact minor units plus a display string. */
export interface PricingMoney {
  /** Exact value in minor units (cents) — the authoritative figure. */
  readonly cents: number;
  /** Decimal display string as the API formatted it, e.g. `39.00`. */
  readonly amount: string;
  /** ISO-4217 code, e.g. `USD`. */
  readonly currency: string;
}

/** What the merchant is actually being charged this cycle, straight from the API. */
export interface PricingCurrentBilling {
  readonly basePlan: PricingMoney;
  readonly extraCost: PricingMoney;
  readonly totalCost: PricingMoney;
}

/** A rate-table row: the tier plus whether the current volume lands in it. */
export interface PricingTierRowData extends PricingTier {
  readonly isActive: boolean;
}

/** Current billing-cycle usage shown in the summary card. */
export interface PricingPlanUsage {
  /** Subscription plan name as the API reports it, e.g. `MakeIt`. */
  readonly planName: string;
  /** Items metered so far in this cycle (sum of line-item quantities), trial items included. */
  readonly itemsInCycle: number;
  /** Items metered during the trial; always free, never tiered. */
  readonly trialItems: number;
  /** Free items consumed out of the free allowance. */
  readonly freeItemsUsed: number;
  /** Size of the free allowance. */
  readonly freeItemsLimit: number;
  /** Items billed beyond the free allowance. */
  readonly extraItems: number;
  /** Date the counters reset, already formatted for display. */
  readonly resetDate: string;
  /** Whether the account has an outstanding payment (Shopify froze the charge). */
  readonly isPaymentOverdue: boolean;
  /** Whether the shop is still inside its introductory trial. */
  readonly isOnTrial: boolean;
  /** Whole days left in the trial; only meaningful while `isOnTrial`. */
  readonly trialDaysLeft: number;
  /** Advertised trial length, shown before the shop has ever subscribed. */
  readonly trialLengthDays: number;
  /** Display-only status label. Never use `status === null` or branch gating on this — use `isActive`. */
  readonly status: PricingPlanStatus;
  /** Whether the app currently serves this shop. Source of truth for feature gating. */
  readonly isActive: boolean;
  /** True once the merchant cancelled on Shopify; the plan still runs until `cancelAt`. */
  readonly isCancelling: boolean;
  /** When a cancelling plan actually ends. `null` unless `isCancelling`. */
  readonly cancelAt: string | null;
  /** What the merchant is really being charged this cycle, as billed. */
  readonly currentBilling: PricingCurrentBilling;
  /**
   * Live rate ladder from the API. Falls back to the bundled constants when the
   * API omits it, so the estimator always has rates to price against.
   */
  readonly tiers: ReadonlyArray<PricingTier>;
}

/** Result of costing a given item volume. */
export interface CostEstimate {
  /** Flat monthly subscription fee. */
  readonly basePlan: number;
  /** Usage-based cost accumulated across tiers. */
  readonly extraCost: number;
  /** `basePlan + extraCost`. */
  readonly totalCost: number;
}

/** One settled billing cycle, shown as a row in the history table. */
export interface PricingHistoryRow {
  readonly id: number;
  /** ISO date the cycle started. */
  readonly periodStart: string;
  /** ISO date the cycle ended. */
  readonly periodEnd: string;
  readonly itemsInCycle: number;
  readonly extraItems: number;
  /** Total charged for the cycle, in USD. */
  readonly totalCost: number;
}
