import BillingIllustration from '@/assets/images/pricing/billing-illustration.svg';
import Text from '@/components/system/Text/Text';
import type { CostEstimate, PricingCurrentBilling } from '@/types/pricing.types';
import { formatExactCurrency, formatMoney } from '@/utils/pricing.util';

interface SummaryRowProps {
  readonly label: string;
  readonly value: string;
}

/** A label/amount pair in the billing breakdown. */
function SummaryRow({ label, value }: SummaryRowProps) {
  return (
    <div className='flex items-center gap-2 rounded-(--radius-16) py-2'>
      <Text size='14' weight='medium' color='muted' className='min-w-0 flex-1'>
        {label}
      </Text>
      <Text size='14' weight='semibold'>
        {value}
      </Text>
    </div>
  );
}

interface CostBlockProps {
  /** Section heading, e.g. `Current cycle`. */
  readonly title: string;
  readonly basePlan: string;
  readonly extraCost: string;
  readonly totalCost: string;
}

/** One labelled cost breakdown: the two component rows plus the monthly total. */
function CostBlock({ title, basePlan, extraCost, totalCost }: CostBlockProps) {
  return (
    <div className='flex w-full flex-col gap-2'>
      <Text size='12' weight='semibold' color='muted' className='uppercase'>
        {title}
      </Text>

      <div className='flex flex-col'>
        <SummaryRow label='Base plan' value={basePlan} />
        <SummaryRow label='Extra cost' value={extraCost} />
      </div>

      <hr className='h-px w-full border-0 bg-(--border-neutral-light)' />

      <div className='flex h-9 items-center gap-2 rounded-(--radius-16) py-2'>
        <Text size='14' weight='medium' color='muted' className='min-w-0 flex-1'>
          Total cost
        </Text>
        <div className='flex items-baseline gap-1 whitespace-nowrap'>
          <Text size='24' weight='semibold' className='tracking-tight'>
            {totalCost}
          </Text>
          <Text size='14' color='muted'>
            / mo
          </Text>
        </div>
      </div>
    </div>
  );
}

interface PricingBillingSummaryProps {
  /** Cost of the volume the estimator is currently simulating. */
  readonly estimate: CostEstimate;
  /**
   * True once the merchant has moved the estimator off the metered volume, at
   * which point this panel prices their simulation instead of the real charge.
   */
  readonly isEstimating?: boolean;
  /** What the merchant is actually being charged this cycle, from the API. */
  readonly currentBilling?: PricingCurrentBilling;
  /** Hides the actual-charge block until the summary has loaded. */
  readonly isBillingLoading?: boolean;
}

/**
 * Right-hand panel showing either what the merchant is really being charged
 * this cycle (from the API, exact to the cent) or — once they drag the
 * estimator's slider — what the volume they are simulating would cost.
 *
 * The two are mutually exclusive — one block, showing one set of figures — and
 * the panel heading switches with them ("Estimated billing" vs "Your
 * billing"). Conflating a settled charge with a client-side simulation is what
 * puts this screen's number at odds with the merchant's Shopify receipt, so
 * that heading is load-bearing, not decoration.
 *
 * Both headings are noun phrases describing what is shown. The imperative form
 * ("Estimate your billing") belongs to the estimator panel on the left, which
 * is a control the merchant acts on; this panel only reports a result.
 *
 * The estimate is formatted to the cent like the settled figures. Rounding it
 * to whole dollars would quote $40 for a $39.80 simulation, which reads as a
 * different, wrong price rather than as an approximation.
 */
export default function PricingBillingSummary({
  estimate,
  isEstimating = false,
  currentBilling,
  isBillingLoading = false,
}: PricingBillingSummaryProps) {
  const showActual = Boolean(currentBilling) && !isBillingLoading && !isEstimating;

  return (
    <aside className='flex w-91 shrink-0 flex-col items-center gap-6 self-stretch p-8'>
      <BillingIllustration aria-hidden='true' className='size-27' />

      {/* The panel's own heading is what distinguishes a simulation from a
          bill, since only one block shows at a time and it carries no title
          of its own. */}
      <Text as='h3' size='16' weight='semibold'>
        {isEstimating ? 'Estimated billing' : 'Your billing'}
      </Text>

      {showActual && currentBilling && (
        <CostBlock
          title=''
          basePlan={formatMoney(currentBilling.basePlan)}
          extraCost={formatMoney(currentBilling.extraCost)}
          totalCost={formatMoney(currentBilling.totalCost)}
        />
      )}

      {/* Replaces the settled block rather than sitting beside it, so the panel
          answers one question at a time. */}
      {isEstimating && (
        <CostBlock
          title=''
          basePlan={formatExactCurrency(estimate.basePlan)}
          extraCost={formatExactCurrency(estimate.extraCost)}
          totalCost={formatExactCurrency(estimate.totalCost)}
        />
      )}
    </aside>
  );
}
