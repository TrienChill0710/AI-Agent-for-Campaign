import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { billingControllerSubscribe, billingControllerCancel } = vi.hoisted(() => ({
  billingControllerSubscribe: vi.fn(),
  billingControllerCancel: vi.fn(),
}));

const toastDanger = vi.hoisted(() => vi.fn());

vi.mock('@/lib/api/sdk.gen', () => ({
  Billing: { billingControllerSubscribe, billingControllerCancel },
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

const { useBillingActions } = await import('@/hooks/useBillingActions');

function renderBillingActions() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    ...renderHook(() => useBillingActions(), {
      wrapper: ({ children }) =>
        React.createElement(QueryClientProvider, { client: queryClient }, children),
    }),
    queryClient,
  };
}

/** Stubs `window.location.href` as a plain writable property so a real jsdom
 * navigation (which throws "not implemented") never happens during the test. */
function stubLocationHref() {
  const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'location');
  let assignedHref = '';

  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      get href() {
        return assignedHref;
      },
      set href(value: string) {
        assignedHref = value;
      },
    },
  });

  return {
    get: () => assignedHref,
    restore: () => {
      if (originalDescriptor) Object.defineProperty(window, 'location', originalDescriptor);
    },
  };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('useBillingActions', () => {
  it('redirects to the exact approvalUrl subscribe returns, unmodified', async () => {
    const location = stubLocationHref();
    billingControllerSubscribe.mockResolvedValue({
      data: {
        data: {
          approvalUrl: 'https://admin.shopify.com/store/foo/charges/app/pricing_plans?x=1&y=2',
        },
      },
    });

    const { result } = renderBillingActions();
    act(() => result.current.subscribe());

    await waitFor(() =>
      expect(location.get()).toBe(
        'https://admin.shopify.com/store/foo/charges/app/pricing_plans?x=1&y=2',
      ),
    );
    location.restore();
  });

  // Cancel is settled server-side and returns the updated summary — it must
  // stay on the page rather than navigate to Shopify.
  it('does not navigate on a successful cancel and refreshes the summary', async () => {
    const location = stubLocationHref();
    billingControllerCancel.mockResolvedValue({
      data: { data: { planName: 'MakeIt', isCancelling: true } },
    });

    const { result, queryClient } = renderBillingActions();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    act(() => result.current.cancel());

    await waitFor(() => expect(invalidateSpy).toHaveBeenCalled());
    expect(location.get()).toBe('');
    location.restore();
  });

  it('runs the cancel callback only after the refreshed summary has landed', async () => {
    billingControllerCancel.mockResolvedValue({
      data: { data: { planName: 'MakeIt', isCancelling: true } },
    });

    const { result, queryClient } = renderBillingActions();
    // Order is recorded rather than asserted on two separate spies: the whole
    // point is that the callback runs AFTER the refetch, so an un-awaited
    // invalidation would let it close the dialog over pre-cancel data.
    const order: Array<string> = [];
    vi.spyOn(queryClient, 'invalidateQueries').mockImplementation(async () => {
      // Defers a turn, so a non-awaited invalidation would lose this race.
      await Promise.resolve();
      order.push('invalidate');
    });
    const onSuccess = vi.fn(() => order.push('callback'));

    act(() => result.current.cancel(onSuccess));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(order).toEqual(['invalidate', 'callback']);
  });

  it('never runs the cancel callback when the request fails', async () => {
    billingControllerCancel.mockRejectedValue(new Error('nope'));

    const { result } = renderBillingActions();
    const onSuccess = vi.fn();

    act(() => result.current.cancel(onSuccess));

    // The caller closes its dialog from this callback, so firing it on failure
    // would tell the merchant a cancellation happened when none did.
    await waitFor(() => expect(result.current.isCancelPending).toBe(false));
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('shows an error and does not navigate when approvalUrl is missing', async () => {
    const location = stubLocationHref();
    billingControllerSubscribe.mockResolvedValue({ data: { data: { approvalUrl: '' } } });

    const { result } = renderBillingActions();
    act(() => result.current.subscribe());

    await waitFor(() => expect(toastDanger).toHaveBeenCalled());
    expect(location.get()).toBe('');
    location.restore();
  });

  it('ignores a second subscribe call while a redirect is already in flight', async () => {
    const location = stubLocationHref();
    billingControllerSubscribe.mockResolvedValue({
      data: {
        data: { approvalUrl: 'https://admin.shopify.com/store/foo/charges/app/pricing_plans' },
      },
    });

    const { result } = renderBillingActions();
    act(() => {
      result.current.subscribe();
      result.current.subscribe();
    });

    await waitFor(() => expect(billingControllerSubscribe).toHaveBeenCalledTimes(1));
    location.restore();
  });

  it('lets the merchant retry after a failed subscribe instead of locking the button', async () => {
    const location = stubLocationHref();
    billingControllerSubscribe.mockRejectedValueOnce(new Error('network error'));

    const { result } = renderBillingActions();
    act(() => result.current.subscribe());
    await waitFor(() => expect(billingControllerSubscribe).toHaveBeenCalledTimes(1));

    // Second attempt must actually reach the API — a stuck re-entry latch here
    // would silently no-op and leave the merchant unable to ever pay.
    billingControllerSubscribe.mockResolvedValueOnce({
      data: {
        data: { approvalUrl: 'https://admin.shopify.com/store/foo/charges/app/pricing_plans' },
      },
    });
    act(() => result.current.subscribe());

    await waitFor(() => expect(billingControllerSubscribe).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(location.get()).toBe('https://admin.shopify.com/store/foo/charges/app/pricing_plans'),
    );
    location.restore();
  });

  it('lets the merchant retry after a 2xx that carried no approvalUrl', async () => {
    const location = stubLocationHref();
    billingControllerSubscribe.mockResolvedValueOnce({ data: { data: { approvalUrl: '' } } });

    const { result } = renderBillingActions();
    act(() => result.current.subscribe());
    await waitFor(() => expect(toastDanger).toHaveBeenCalled());

    billingControllerSubscribe.mockResolvedValueOnce({
      data: {
        data: { approvalUrl: 'https://admin.shopify.com/store/foo/charges/app/pricing_plans' },
      },
    });
    act(() => result.current.subscribe());

    await waitFor(() => expect(billingControllerSubscribe).toHaveBeenCalledTimes(2));
    location.restore();
  });

  it('lets the merchant retry after a failed cancel', async () => {
    const location = stubLocationHref();
    billingControllerCancel.mockRejectedValueOnce(new Error('network error'));

    const { result } = renderBillingActions();
    act(() => result.current.cancel());
    await waitFor(() => expect(billingControllerCancel).toHaveBeenCalledTimes(1));

    billingControllerCancel.mockResolvedValueOnce({
      data: { data: { planName: 'MakeIt', isCancelling: true } },
    });
    act(() => result.current.cancel());

    await waitFor(() => expect(billingControllerCancel).toHaveBeenCalledTimes(2));
    location.restore();
  });
});
