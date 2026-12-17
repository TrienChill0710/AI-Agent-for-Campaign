/**
 * Raw subscription status as Shopify/BE report it. Values mirror the
 * `status` enum on `BillingSummaryResponseDto` exactly — display-only, never
 * used for gating (use `isActive` for that).
 */
export enum PricingPlanStatus {
  TRIALING = 'trialing',
  ACTIVE = 'active',
  FROZEN = 'frozen',
  CANCELLED = 'cancelled',
}

/**
 * The 5 mutually-exclusive UI states the pricing screen can be in, resolved by
 * `resolvePlanState` from the overlapping usage flags. Priority order is
 * load-bearing — see that function's doc comment.
 */
export enum PlanState {
  OVERDUE = 'overdue',
  CANCELLING = 'cancelling',
  INACTIVE = 'inactive',
  TRIAL = 'trial',
  ACTIVE = 'active',
}

/** `mutationKey` values for the billing mutations, registered in `MUTATION_MESSAGE`. */
export enum BillingMutationKey {
  SUBSCRIBE = 'billing-subscribe',
  CANCEL = 'billing-cancel',
}
