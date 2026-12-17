/**
 * Tier arithmetic for the cost estimator: clamping a volume, pricing it
 * against a rate ladder, and describing that ladder as table rows.
 *
 * Split from `pricing.util.ts` so the money-formatting and plan-state helpers
 * there stay separate from the arithmetic — these are the functions where an
 * off-by-one silently misprices, so they earn their own file and test suite.
 *
 * Every function takes the ladder as a parameter, defaulting to the bundled
 * constants: the API's live tiers are authoritative once loaded, and the
 * constants only cover the pre-load frame.
 */
import {
  FALLBACK_BASE_PLAN_PRICE,
  ITEM_SLIDER_MAX,
  ITEM_SLIDER_MIN,
  FALLBACK_PRICING_TIERS,
} from '@/constants/pricing.constant';
import type { CostEstimate, PricingTier, PricingTierRowData } from '@/types/pricing.types';

/**
 * Coerce arbitrary input (manual typing, stale state) into a usable item
 * count, so a bad value can never poison the downstream arithmetic.
 *
 * `NaN` has no position on the range and falls back to the minimum; the
 * infinities do, and clamp to their respective ends like any other overflow.
 */
export function clampItemCount(
  value: number,
  min: number = ITEM_SLIDER_MIN,
  max: number = ITEM_SLIDER_MAX,
): number {
  if (Number.isNaN(value)) return min;
  if (!Number.isFinite(value)) return value > 0 ? max : min;
  return Math.min(Math.max(Math.trunc(value), min), max);
}

/** How many of `totalItems` fall inside a tier spanning `from`..`to`. */
function itemsInTier(totalItems: number, from: number, to: number | null): number {
  if (totalItems < from) return 0;
  const upperBound = to ?? totalItems;
  return Math.min(totalItems, upperBound) - from + 1;
}

/**
 * Sanitises a volume for arithmetic **without** imposing the slider's ceiling.
 *
 * `clampItemCount` caps at `ITEM_SLIDER_MAX`, which is a UI affordance, not a
 * billing rule. Applying it to money would silently price 1,000,000 items the
 * same as 15,000 — the ladder's unbounded top tier exists precisely so volume
 * above the slider still costs more.
 */
function sanitiseItemCount(value: number): number {
  if (!Number.isFinite(value)) return value > 0 ? Number.MAX_SAFE_INTEGER : ITEM_SLIDER_MIN;
  return Math.max(Math.trunc(value), ITEM_SLIDER_MIN);
}

/**
 * Usage cost for a volume, charged marginally: every tier bills only its own
 * slice of the total, so crossing a boundary never re-prices earlier items.
 *
 * Prices the volume it is given, unbounded above — see `sanitiseItemCount`.
 *
 * Rounded to cents — accumulating floating-point unit prices over millions of
 * items otherwise leaves visible drift in the displayed total.
 */
export function calculateExtraCost(
  totalItems: number,
  tiers: ReadonlyArray<PricingTier> = FALLBACK_PRICING_TIERS,
): number {
  const items = sanitiseItemCount(totalItems);

  const cost = tiers.reduce((runningTotal, tier) => {
    const billableItems = itemsInTier(items, tier.from, tier.to);
    return runningTotal + billableItems * tier.unitPrice;
  }, 0);

  return Math.round(cost * 100) / 100;
}

/**
 * Full cost breakdown for a volume: flat fee, usage, and their sum.
 *
 * `tiers` and `basePlan` default to the bundled constants so the estimator
 * still prices correctly before the summary has loaded; once it has, the
 * caller passes the API's live ladder and base fee instead.
 *
 * `totalItems` is priced unbounded above — the slider's ceiling is a UI limit,
 * not a billing one. `getTierBreakdown` sanitises the same way, so the row it
 * highlights always matches the tier this priced against.
 */
export function estimateCost(
  totalItems: number,
  tiers: ReadonlyArray<PricingTier> = FALLBACK_PRICING_TIERS,
  basePlan: number = FALLBACK_BASE_PLAN_PRICE,
): CostEstimate {
  const extraCost = calculateExtraCost(totalItems, tiers);

  return {
    basePlan,
    extraCost,
    totalCost: Math.round((basePlan + extraCost) * 100) / 100,
  };
}

/**
 * Rate-table rows for the estimator. Exactly one row is active — the tier the
 * current volume lands in — which drives the highlighted row in the UI.
 */
export function getTierBreakdown(
  totalItems: number,
  tiers: ReadonlyArray<PricingTier> = FALLBACK_PRICING_TIERS,
): ReadonlyArray<PricingTierRowData> {
  // Unclamped, matching `calculateExtraCost`: a volume past the slider ceiling
  // must highlight the tier it is actually priced in, not the one the slider
  // happens to stop at.
  const items = sanitiseItemCount(totalItems);

  return tiers.map((tier) => ({
    ...tier,
    isActive: items >= tier.from && (tier.to === null || items <= tier.to),
  }));
}
