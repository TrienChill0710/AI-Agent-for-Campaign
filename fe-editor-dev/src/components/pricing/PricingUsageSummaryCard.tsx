import Badge from '@/components/system/Badge/Badge';
import Text from '@/components/system/Text/Text';
import type { PricingPlanUsage } from '@/types/pricing.types';
import { getPlanHeadline } from '@/utils/pricing.util';

interface StatProps {
  readonly label: string;
  readonly value: string;
  /** Rendered dimmed right after `value`, e.g. the `/100` in `0/100`. */
  readonly suffix?: string;
}

/** One of the three usage figures in the card. */
function UsageStat({ label, value, suffix }: StatProps) {
  return (
    <div className='flex w-40 flex-col items-center justify-center gap-1'>
      <Text size='14' weight='medium' color='muted'>
        {label}
      </Text>
      <div className='flex items-start'>
        <Text size='16' weight='semibold'>
          {value}
        </Text>
        {suffix && (
          <Text size='16' weight='semibold' color='subtle'>
            {suffix}
          </Text>
        )}
      </div>
    </div>
  );
}

interface PricingUsageSummaryCardProps {
  readonly usage: PricingPlanUsage;
}

/**
 * Headline block for the current billing cycle: plan status, the explanatory
 * copy, and the three usage counters with their reset date.
 */
export default function PricingUsageSummaryCard({ usage }: PricingUsageSummaryCardProps) {
  return (
    <section className='flex flex-col items-center gap-6 rounded-(--radius-24) bg-(--background-common-surface)'>
      <header className='flex w-full flex-col items-center gap-3'>
        <div className='flex items-center gap-2'>
          <Text as='h2' size='24' weight='semibold' className='tracking-tight'>
            {getPlanHeadline(usage)}
          </Text>
          {usage.planName && <Badge state='active' label={usage.planName} />}
          {usage.isPaymentOverdue && <Badge state='danger' label='Payment overdue' />}
        </div>
        <Text size='12' color='muted' className='text-center'>
          Your app will keep running after you reach your free item limit.
          <br />
          Additional items will be charged a transaction fee.
        </Text>
      </header>

      <div className='flex flex-col items-center gap-5'>
        <div className='flex items-start gap-6 rounded-(--radius-16) border border-(--border-neutral-light) bg-(--background-common-surface) p-6'>
          <UsageStat label='Items in cycle' value={usage.itemsInCycle.toLocaleString('en-US')} />
          <UsageStat
            label='Free items used'
            value={usage.freeItemsUsed.toLocaleString('en-US')}
            suffix={`/${usage.freeItemsLimit.toLocaleString('en-US')}`}
          />
          <UsageStat label='Extra items' value={usage.extraItems.toLocaleString('en-US')} />
        </div>

        {/* Suppressed entirely when the date is missing: `resetDate` is `''`
            both in the pre-load fallback and whenever the API omits `resetAt`,
            and a bare "Reset items on" reads as a rendering fault. */}
        {usage.resetDate && (
          <Text size='12' weight='medium' color='muted'>
            Reset items on {usage.resetDate}
          </Text>
        )}
      </div>
    </section>
  );
}
