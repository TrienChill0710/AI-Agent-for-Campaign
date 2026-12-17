'use client';

import Slider from '@/components/system/Slider/Slider';
import Text from '@/components/system/Text/Text';
import { ITEM_SLIDER_MAX, ITEM_SLIDER_MIN, ITEM_SLIDER_STEP } from '@/constants/pricing.constant';
import type { PricingTier } from '@/types/pricing.types';
import { getTierBreakdown } from '@/utils/pricing-tier-math.util';
import PricingItemCountField from './PricingItemCountField';
import PricingTierRow from './PricingTierRow';

interface PricingCostEstimatorProps {
  /** Volume being priced: the metered count until the merchant drags the slider. */
  readonly totalItems: number;
  /** Live rate ladder from the API; omitted, the bundled constants are used. */
  readonly tiers?: ReadonlyArray<PricingTier>;
  /** Receives the simulated volume as the merchant drags the slider. */
  readonly onItemsChange?: (items: number) => void;
}

/**
 * Cost breakdown for a volume the merchant can simulate: the slider starts at
 * the items actually metered this cycle and can be dragged to price a
 * different volume, with the rate ladder below highlighting whichever tier
 * that volume lands in.
 *
 * The field and the slider are two ways into the same value: both edit it,
 * neither holds a copy, so they cannot drift apart. The field additionally has
 * to report a real metered volume past the ceiling in full, which the slider
 * cannot — its handle stops at the end of the track.
 */
export default function PricingCostEstimator({
  totalItems,
  tiers: rateLadder,
  onItemsChange,
}: PricingCostEstimatorProps) {
  const tiers = getTierBreakdown(totalItems, rateLadder);

  return (
    <section className='flex min-w-0 flex-1 flex-col gap-6 rounded-(--radius-16) bg-(--background-common-surface) p-8 shadow-(--effect-elevation-bottom-100)'>
      <Text as='h3' size='20' weight='semibold' className='tracking-tight'>
        Estimate your cost
      </Text>

      <div className='flex flex-col gap-5'>
        <div className='flex items-center gap-4'>
          <Text size='16' weight='semibold' className='min-w-0 flex-1'>
            Total items
          </Text>
          <div className='flex shrink-0 items-center gap-2.5'>
            <PricingItemCountField
              totalItems={totalItems}
              onCommit={(items) => onItemsChange?.(items)}
            />
            <Text size='14' color='muted'>
              items
            </Text>
          </div>
        </div>

        {/* Inline width: Slider.module.css pins `.root` to 200px, and Tailwind v4
            utilities sit in a cascade layer that loses to unlayered module rules. */}
        <Slider
          // Distinct from the input's name: both controls edit the same value
          // independently now, so sharing one accessible name would announce
          // two indistinguishable "Total items" controls.
          aria-label='Total items slider'
          style={{ width: '100%' }}
          showOutput={false}
          minValue={ITEM_SLIDER_MIN}
          maxValue={ITEM_SLIDER_MAX}
          step={ITEM_SLIDER_STEP}
          // Pinned at the ceiling for a volume that ran past the track — the
          // field above still reports the real count, and pricing stays
          // unbounded. Only the handle stops.
          value={Math.min(totalItems, ITEM_SLIDER_MAX)}
          // React Aria types `onChange` for multi-thumb sliders; this one has a
          // single thumb, so the array case never occurs — narrow it here
          // rather than pushing the union onto every caller.
          onChange={(value) => onItemsChange?.(Array.isArray(value) ? value[0] : value)}
        />
      </div>

      <div className='flex flex-col'>
        {tiers.map((tier) => (
          <PricingTierRow key={`${tier.from}-${tier.to ?? 'max'}`} tier={tier} />
        ))}
      </div>
    </section>
  );
}
