'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import toast from '@/components/system/Toast/Toast';
import { BillingMutationKey } from '@/enums/pricing.enum';
import {
  billingControllerCancelMutation,
  billingControllerGetSummaryQueryKey,
  billingControllerSubscribeMutation,
} from '@/lib/api/@tanstack/react-query.gen';

/**
 * Redirects the browser to a Shopify-hosted URL the API returned. The value is
 * treated as fully opaque — never parsed, validated, or reconstructed — which
 * is what lets this work whether `approvalUrl` is a Managed Pricing page or a
 * Billing API `confirmationUrl`; FE never needs to know which.
 *
 * `router.push` cannot be used here: the target is an external origin
 * (`admin.shopify.com`), which the Next.js router does not handle.
 */
function redirectToShopify(approvalUrl: string | undefined): boolean {
  if (!approvalUrl) {
    toast.danger('Could not start checkout. Please try again.');
    return false;
  }
  window.location.href = approvalUrl;
  return true;
}

/**
 * Subscribe/cancel actions for the billing flow.
 *
 * `subscribe` resolves to a Shopify approval URL and navigates away
 * immediately, so its `mutationKey` is registered in `NO_SHOW_MESSAGE_SUCCESS`
 * — a generic "Success" toast would otherwise flash mid-redirect.
 *
 * `cancel` needs no redirect at all: the API cancels on Shopify itself and
 * returns the updated billing summary, so the flow stays on the page — the
 * summary query is refetched and the caller's `onSuccess` (which closes the
 * confirm dialog) runs only once that fresh data has landed.
 */
export function useBillingActions() {
  const queryClient = useQueryClient();

  // Latched only for the moment between "redirect started" and the browser
  // actually leaving the page, so a double-click can't fire two charges. It
  // must be released on every path that does NOT navigate away (failed
  // request, or a 2xx with no usable URL) — otherwise the merchant is locked
  // out of the button until a full remount and simply cannot pay.
  const isRedirectingRef = useRef(false);

  const subscribeMutation = useMutation({
    ...billingControllerSubscribeMutation(),
    mutationKey: [BillingMutationKey.SUBSCRIBE],
    onSuccess: (response) => {
      if (!redirectToShopify(response.data?.approvalUrl)) isRedirectingRef.current = false;
    },
    onError: () => {
      isRedirectingRef.current = false;
    },
  });

  const cancelMutation = useMutation({
    ...billingControllerCancelMutation(),
    mutationKey: [BillingMutationKey.CANCEL],
    // Awaited so the mutation stays pending until the refetched summary is in
    // cache. Resolving earlier would let the caller close its dialog while the
    // screen still renders the pre-cancel state, which reads as a no-op.
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billingControllerGetSummaryQueryKey() });
    },
  });

  const subscribe = () => {
    if (isRedirectingRef.current) return;
    isRedirectingRef.current = true;
    subscribeMutation.mutate({});
  };

  /**
   * `onSuccess` fires only after the cancellation settled AND the refreshed
   * summary landed, so a caller can use it to close its confirm dialog. On
   * failure it is never called: the dialog must stay open, with its button
   * live again, so the merchant can retry without reopening it.
   */
  const cancel = (onSuccess?: () => void) => {
    cancelMutation.mutate({}, { onSuccess: () => onSuccess?.() });
  };

  return {
    subscribe,
    cancel,
    isSubscribing: subscribeMutation.isPending,
    isCancelPending: cancelMutation.isPending,
  };
}
