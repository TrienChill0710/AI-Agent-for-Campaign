import { BadgeCheck } from 'lucide-react';
import Text from '@/components/system/Text/Text';
import type { PricingTierRowData } from '@/types/pricing.types';
import { formatUnitPrice } from '@/utils/pricing.util';

interface PricingTierRowProps {
  readonly tier: PricingTierRowData;
}

/**
 * A single rate in the tier ladder. The tier the current volume falls into is
 * marked with a check icon and primary colouring, so the active rate reads at
 * a glance while the rest stay quiet.
 */
export default function PricingTierRow({ tier }: PricingTierRowProps) {
  const { isActive, label, unitPrice } = tier;

  return (
    <div className='flex items-center gap-2 rounded-(--radius-16) py-3'>
      {isActive && (
        <BadgeCheck
          size={20}
          aria-hidden='true'
          className='shrink-0 text-(--content-primary-default)'
        />
      )}
      <Text
        size='14'
        weight='medium'
        color={isActive ? 'primary' : 'muted'}
        className='min-w-0 flex-1'
      >
        {label}
      </Text>
      <div className='flex shrink-0 items-center gap-1 whitespace-nowrap'>
        <Text size='14' weight='medium'>
          {formatUnitPrice(unitPrice)}
        </Text>
        <Text size='14' color='muted'>
          / item
        </Text>
      </div>
    </div>
  );
}
