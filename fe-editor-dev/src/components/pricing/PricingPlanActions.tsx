import dayjs from 'dayjs';
import type { ReactNode } from 'react';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';
import { PlanState } from '@/enums/pricing.enum';
import type { PricingPlanUsage } from '@/types/pricing.types';

interface PricingPlanActionsProps {
  readonly state: PlanState;
  readonly usage: PricingPlanUsage;
  readonly onSubscribe: () => void;
  readonly onCancelRequest: () => void;
  readonly isSubscribing: boolean;
}

interface SubscribeCtaProps {
  readonly label: string;
  readonly helperText: ReactNode;
  readonly isSubscribing: boolean;
  readonly onSubscribe: () => void;
}

/** Shared shape for OVERDUE / CANCELLING / INACTIVE: a primary CTA plus one helper line. */
function SubscribeCta({ label, helperText, isSubscribing, onSubscribe }: SubscribeCtaProps) {
  return (
    <div className='flex flex-col items-center gap-2'>
      <Button variant='fill' color='primary' isDisabled={isSubscribing} onPress={onSubscribe}>
        {isSubscribing ? 'Redirecting…' : label}
      </Button>
      {helperText && (
        <Text size='12' color='muted'>
          {helperText}
        </Text>
      )}
    </div>
  );
}

/**
 * The one correct CTA for each of the 5 plan states, chosen by
 * `resolvePlanState`'s priority order rather than re-deriving it here.
 */
export default function PricingPlanActions({
  state,
  usage,
  onSubscribe,
  onCancelRequest,
  isSubscribing,
}: PricingPlanActionsProps) {
  switch (state) {
    case PlanState.OVERDUE:
      return (
        <SubscribeCta
          label='Update payment on Shopify'
          helperText='Some features are limited until your payment is resolved.'
          isSubscribing={isSubscribing}
          onSubscribe={onSubscribe}
        />
      );

    case PlanState.CANCELLING:
      return (
        <SubscribeCta
          label='Resubscribe'
          helperText={
            <>
              Your plan ends on{' '}
              {usage.cancelAt
                ? dayjs(usage.cancelAt).format('MMM D, YYYY')
                : 'the end of your cycle'}
            </>
          }
          isSubscribing={isSubscribing}
          onSubscribe={onSubscribe}
        />
      );

    case PlanState.INACTIVE:
      return (
        <SubscribeCta
          label='Subscribe'
          helperText={
            usage.trialLengthDays > 0 ? `Includes a ${usage.trialLengthDays}-day free trial.` : null
          }
          isSubscribing={isSubscribing}
          onSubscribe={onSubscribe}
        />
      );

    // A trial is already a subscription, so there is nothing to subscribe to
    // from here — cancelling is the only action, same as an active plan.
    case PlanState.TRIAL:
    case PlanState.ACTIVE:
      return (
        <Button variant='outline' color='neutral' onPress={onCancelRequest}>
          Cancel plan
        </Button>
      );
  }
}
