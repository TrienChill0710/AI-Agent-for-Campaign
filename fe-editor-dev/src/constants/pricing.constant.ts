import type { PricingTier } from '@/types/pricing.types';

/**
 * Fallback rate ladder and flat fee, used **only** for the frame before the
 * billing summary has loaded (or when it fails to).
 *
 * Every real figure on screen comes from the API: money actually billed from
 * `billing.*.amount`, and the estimator's own base fee and tiers from
 * `basePlan` / `tiers` on the summary. These constants exist so the estimator
 * has something dimensionally sane to render pre-load — they are not a
 * second source of truth for price, and drifting from the backend only
 * affects that first frame.
 */
export const FALLBACK_BASE_PLAN_PRICE = 39;

/** Items included at no cost each cycle, pre-load fallback. */
export const FALLBACK_FREE_ITEMS_LIMIT = 100;

/**
 * Progressive rate ladder — each tier prices only the items that fall inside
 * it, so a volume spanning several tiers pays each tier's rate on its own
 * slice. Pre-load fallback, same caveat as `FALLBACK_BASE_PLAN_PRICE`.
 */
export const FALLBACK_PRICING_TIERS: ReadonlyArray<PricingTier> = [
  {
    from: 1,
    to: 100,
    unitPrice: 0,
    label: `Free first ${FALLBACK_FREE_ITEMS_LIMIT} items`,
  },
  { from: 101, to: 1_000, unitPrice: 0.4, label: '101 – 1,000 items' },
  { from: 1_001, to: 10_000, unitPrice: 0.2, label: '1,001 – 10,000 items' },
  { from: 10_001, to: null, unitPrice: 0.1, label: '10,001+ items' },
];

/**
 * Bounds and step for the item-volume estimator, shared by its slider and its
 * input so the two can never accept different ranges. The ceiling reaches well
 * past the last tier's 10,001 threshold, giving the unbounded rate room to
 * show travel on the track.
 *
 * This is a UI limit on what the merchant can *simulate*, not a billing rule:
 * a real metered volume beyond it pins the handle at the end and is still
 * priced in full. See `sanitiseItemCount` in `pricing-tier-math.util.ts`.
 */
export const ITEM_SLIDER_MIN = 0;
export const ITEM_SLIDER_MAX = 50000;
export const ITEM_SLIDER_STEP = 1;
