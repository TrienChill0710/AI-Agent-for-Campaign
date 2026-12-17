import { describe, expect, it } from 'vitest';
import { FALLBACK_BASE_PLAN_PRICE, ITEM_SLIDER_MAX } from '@/constants/pricing.constant';
import {
  calculateExtraCost,
  clampItemCount,
  estimateCost,
  getTierBreakdown,
} from '@/utils/pricing-tier-math.util';

/** Tier capacities: 100 free, 900 @ $0.40, 9,000 @ $0.20, remainder @ $0.10. */
const TIER_2_TOTAL = 900 * 0.4; // 360
const TIER_3_TOTAL = 9_000 * 0.2; // 1,800

describe('clampItemCount', () => {
  it('keeps values inside the slider range untouched', () => {
    expect(clampItemCount(5_000)).toBe(5_000);
  });

  it('floors negative input to the minimum', () => {
    expect(clampItemCount(-1)).toBe(0);
  });

  it('caps input at the maximum', () => {
    expect(clampItemCount(ITEM_SLIDER_MAX + 1_000)).toBe(ITEM_SLIDER_MAX);
  });

  it('collapses non-finite input to the minimum instead of propagating NaN', () => {
    expect(clampItemCount(Number.NaN)).toBe(0);
    expect(clampItemCount(Number.POSITIVE_INFINITY)).toBe(ITEM_SLIDER_MAX);
  });

  it('truncates fractional item counts', () => {
    expect(clampItemCount(10.9)).toBe(10);
  });
});

describe('calculateExtraCost', () => {
  it('charges nothing when no items were metered', () => {
    expect(calculateExtraCost(0)).toBe(0);
  });

  it('charges nothing across the whole free allowance', () => {
    expect(calculateExtraCost(1)).toBe(0);
    expect(calculateExtraCost(99)).toBe(0);
    expect(calculateExtraCost(100)).toBe(0);
  });

  it('bills the first item past the free allowance at the tier-2 rate', () => {
    expect(calculateExtraCost(101)).toBeCloseTo(0.4, 2);
  });

  it('bills the full tier-2 span at its own rate', () => {
    // 900 items (101..1,000) × $0.40
    expect(calculateExtraCost(1_000)).toBeCloseTo(TIER_2_TOTAL, 2);
  });

  it('rolls into tier 3 without re-pricing earlier items', () => {
    // tier 2 in full, plus a single item at $0.20
    expect(calculateExtraCost(1_001)).toBeCloseTo(TIER_2_TOTAL + 0.2, 2);
  });

  it('bills the full tier-3 span at its own rate', () => {
    // 900 × $0.40 + 9,000 × $0.20
    expect(calculateExtraCost(10_000)).toBeCloseTo(TIER_2_TOTAL + TIER_3_TOTAL, 2);
  });

  it('rolls into the unbounded tier at its own rate', () => {
    expect(calculateExtraCost(10_001)).toBeCloseTo(TIER_2_TOTAL + TIER_3_TOTAL + 0.1, 2);
  });

  it('accumulates marginally across every tier at high volume', () => {
    // Derived from the slider ceiling so the case keeps spanning all four tiers
    // if those bounds are ever retuned: 360 + 1,800 + the remainder × $0.10.
    const expected = TIER_2_TOTAL + TIER_3_TOTAL + (ITEM_SLIDER_MAX - 10_000) * 0.1;
    expect(calculateExtraCost(ITEM_SLIDER_MAX)).toBeCloseTo(expected, 2);
  });

  it('increases monotonically as volume grows', () => {
    const volumes = [0, 100, 101, 1_000, 1_001, 10_000, 10_001, 100_000];
    // Wrapped, not point-free: `calculateExtraCost` now takes a tier list as
    // its second argument, which `map` would otherwise fill with the index.
    const costs = volumes.map((volume) => calculateExtraCost(volume));

    for (let i = 1; i < costs.length; i += 1) {
      expect(costs[i]).toBeGreaterThanOrEqual(costs[i - 1]);
    }
  });

  it('keeps pricing volume above the slider ceiling', () => {
    // Regression: the cost path used to clamp to `ITEM_SLIDER_MAX`, so every
    // volume past the slider quoted an identical figure. Strict `>` — the
    // monotonic case above passes on equality and so never caught this.
    expect(calculateExtraCost(100_000)).toBeGreaterThan(calculateExtraCost(ITEM_SLIDER_MAX));

    // Priced on the unbounded tier: 360 + 1,800 + 90,000 × $0.10.
    expect(calculateExtraCost(100_000)).toBeCloseTo(
      TIER_2_TOTAL + TIER_3_TOTAL + (100_000 - 10_000) * 0.1,
      2,
    );
  });

  it('clamps out-of-range input rather than returning NaN', () => {
    expect(calculateExtraCost(-500)).toBe(0);
    expect(Number.isFinite(calculateExtraCost(Number.NaN))).toBe(true);
  });
});

describe('estimateCost', () => {
  it('adds the flat plan fee to usage cost', () => {
    const estimate = estimateCost(1_000);

    expect(estimate.basePlan).toBe(FALLBACK_BASE_PLAN_PRICE);
    expect(estimate.extraCost).toBeCloseTo(TIER_2_TOTAL, 2);
    expect(estimate.totalCost).toBeCloseTo(FALLBACK_BASE_PLAN_PRICE + TIER_2_TOTAL, 2);
  });

  it('bills only the base plan while inside the free allowance', () => {
    const estimate = estimateCost(100);

    expect(estimate.extraCost).toBe(0);
    expect(estimate.totalCost).toBe(FALLBACK_BASE_PLAN_PRICE);
  });
});

describe('getTierBreakdown', () => {
  it('returns every tier in ladder order', () => {
    const tiers = getTierBreakdown(0);

    expect(tiers).toHaveLength(4);
    expect(tiers.map((tier) => tier.unitPrice)).toEqual([0, 0.4, 0.2, 0.1]);
  });

  it.each([
    [1, 0],
    [100, 0],
    [101, 1],
    [1_000, 1],
    [1_001, 2],
    [10_000, 2],
    [10_001, 3],
    [ITEM_SLIDER_MAX, 3],
    // Past the slider ceiling: still the unbounded tier, not a clamped read.
    [100_000, 3],
  ])('marks the tier containing %i as active', (items, expectedIndex) => {
    const tiers = getTierBreakdown(items);
    const activeIndexes = tiers.flatMap((tier, index) => (tier.isActive ? [index] : []));

    expect(activeIndexes).toEqual([expectedIndex]);
  });

  it('marks no tier active when there are no items', () => {
    expect(getTierBreakdown(0).some((tier) => tier.isActive)).toBe(false);
  });
});

describe('tier-aware pricing with an API ladder', () => {
  /** A flat $1/item ladder, deliberately unlike the bundled constants. */
  const API_TIERS = [
    { from: 1, to: 10, unitPrice: 0, label: 'Free first 10 items' },
    { from: 11, to: null, unitPrice: 1, label: '11+ items' },
  ];

  it('prices against the supplied ladder, not the bundled constants', () => {
    // 10 free + 15 billed at $1 — the bundled ladder would say $0 here.
    expect(calculateExtraCost(25, API_TIERS)).toBe(15);
  });

  it('prices a supplied ladder far beyond the slider ceiling', () => {
    // Proves the uncapped path is generic, not tuned to the bundled tiers:
    // 10 free, then 9,999,990 at $1 on this ladder's own unbounded tier.
    expect(calculateExtraCost(10_000_000, API_TIERS)).toBe(9_999_990);
  });

  it('totals the estimate from the supplied ladder and base fee', () => {
    const estimate = estimateCost(25, API_TIERS, 10);

    expect(estimate.basePlan).toBe(10);
    expect(estimate.extraCost).toBe(15);
    expect(estimate.totalCost).toBe(25);
  });

  it('highlights the active row of the supplied ladder', () => {
    const rows = getTierBreakdown(25, API_TIERS);

    expect(rows.map((row) => row.isActive)).toEqual([false, true]);
  });

  it('still uses the bundled ladder when none is supplied', () => {
    expect(calculateExtraCost(25)).toBe(0);
    expect(estimateCost(25).basePlan).toBe(FALLBACK_BASE_PLAN_PRICE);
  });
});
