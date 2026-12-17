'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';
import routers from '@/constants/router.constant';
import {
  billingControllerConfirmOptions,
  billingControllerGetSummaryQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';

/**
 * How long to wait on a confirm that has neither resolved nor failed before
 * offering a way out. Generous on purpose — a slow-but-working confirm must
 * finish normally rather than being second-guessed into the error card.
 */
const CONFIRM_TIMEOUT_MS = 15_000;

/**
 * Landing point for Shopify's Return URL after the merchant picks a plan or
 * cancels. This is a real browser redirect, not a server-to-server callback,
 * so confirming and moving on both happen client-side.
 *
 * `confirm` is the fast path, not the only one: `/pricing` also refetches the
 * summary on mount (see `usePlanUsage`), so a failure here is recoverable —
 * the backend reconciles with Shopify independently either way.
 */
export default function BillingCallbackView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const handledRef = useRef(false);
  const [hasTimedOut, setHasTimedOut] = useState(false);

  const { isSuccess, isError, error, refetch } = useQuery({
    ...billingControllerConfirmOptions(),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!isSuccess || handledRef.current) return;
    handledRef.current = true;

    queryClient.invalidateQueries({ queryKey: billingControllerGetSummaryQueryKey() });
    router.replace(routers.pricing.router);
  }, [isSuccess, queryClient, router]);

  // A stalled request is neither success nor error, so the query would leave
  // the merchant on the spinner forever — on the one screen where they have
  // just been charged. Fall through to the same recoverable card after a wait
  // long enough that a merely slow confirm still resolves normally.
  useEffect(() => {
    if (isSuccess || isError) return;

    const timer = setTimeout(() => setHasTimedOut(true), CONFIRM_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isSuccess, isError]);

  if (isError || hasTimedOut) {
    return (
      <div className='flex min-h-screen items-center justify-center p-4'>
        <div className='flex max-w-md flex-col items-center gap-3 text-center'>
          <Text as='h1' size='24' weight='semibold'>
            We couldn't confirm your subscription
          </Text>
          <Text size='14' color='muted'>
            {/* A timeout has no error to report — say it took too long rather
                than claiming a failure we never actually observed. */}
            {error instanceof Error
              ? error.message
              : hasTimedOut
                ? 'This is taking longer than expected.'
                : 'Something went wrong reaching our server.'}{' '}
            If Shopify already charged you, this will be reflected shortly — you don't need to pay
            again.
          </Text>
          <div className='mt-2 flex items-center gap-3'>
            <Button
              variant='outline'
              color='neutral'
              onPress={() => {
                setHasTimedOut(false);
                refetch();
              }}
            >
              Retry
            </Button>
            <Button
              variant='ghost'
              color='neutral'
              onPress={() => router.replace(routers.pricing.router)}
            >
              Back to pricing
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='flex min-h-screen items-center justify-center p-4'>
      <div
        className='flex flex-col items-center gap-4'
        role='status'
        aria-label='Confirming your subscription'
      >
        <div className='size-8 animate-spin rounded-full border-4 border-(--border-primary-default) border-t-transparent' />
        <Text size='14' color='muted'>
          Confirming your subscription…
        </Text>
      </div>
    </div>
  );
}
