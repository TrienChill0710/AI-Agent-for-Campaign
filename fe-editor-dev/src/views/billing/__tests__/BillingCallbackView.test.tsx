import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { billingControllerConfirm } = vi.hoisted(() => ({
  billingControllerConfirm: vi.fn(),
}));

const routerReplace = vi.hoisted(() => vi.fn());

vi.mock('@/lib/api/sdk.gen', () => ({
  Billing: { billingControllerConfirm },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: routerReplace, push: vi.fn() }),
}));

const { default: BillingCallbackView } = await import('@/views/billing/BillingCallbackView');

function renderCallback() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
  render(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(BillingCallbackView),
    ),
  );
  return { invalidateSpy };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('BillingCallbackView', () => {
  it('offers a way out instead of spinning forever when confirm never settles', async () => {
    // A stalled request is neither success nor error, so without the timeout
    // the merchant is stranded on the spinner — on the screen they land on
    // straight after being charged.
    vi.useFakeTimers();
    billingControllerConfirm.mockReturnValue(new Promise(() => {}));

    try {
      renderCallback();
      expect(screen.getByRole('status')).toBeInTheDocument();

      // The timeout fires a state update, so it has to run inside `act`.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000);
      });

      // The copy is split across JSX nodes, so match on rendered text rather
      // than one node; ancestors match too, hence getAllByText.
      expect(
        screen.getAllByText((_, el) =>
          Boolean(el?.textContent?.includes('This is taking longer than expected.')),
        ).length,
      ).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Back to pricing' })).toBeInTheDocument();
      expect(routerReplace).not.toHaveBeenCalled();
    } finally {
      // Restore even if an assertion throws — a leaked fake clock would hang
      // every later test in this file.
      vi.useRealTimers();
    }
  });

  it('shows a spinner while confirming', () => {
    billingControllerConfirm.mockReturnValue(new Promise(() => {}));

    renderCallback();

    expect(
      screen.getByRole('status', { name: 'Confirming your subscription' }),
    ).toBeInTheDocument();
  });

  it('invalidates the summary query and navigates to /pricing exactly once on success', async () => {
    billingControllerConfirm.mockResolvedValue({ data: { data: { planName: 'MakeIt' } } });

    const { invalidateSpy } = renderCallback();

    await waitFor(() => expect(routerReplace).toHaveBeenCalledTimes(1));
    expect(routerReplace).toHaveBeenCalledWith('/pricing');
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
  });

  it('shows a recoverable error and does not navigate when confirm fails', async () => {
    billingControllerConfirm.mockRejectedValue(new Error('network error'));

    renderCallback();

    await waitFor(() =>
      expect(screen.getByText("We couldn't confirm your subscription")).toBeInTheDocument(),
    );
    expect(routerReplace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back to pricing' })).toBeInTheDocument();
  });

  it('retries confirm when Retry is pressed', async () => {
    const user = userEvent.setup();
    billingControllerConfirm.mockRejectedValue(new Error('network error'));

    renderCallback();

    await waitFor(() => expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument());
    expect(billingControllerConfirm).toHaveBeenCalledTimes(1);

    billingControllerConfirm.mockResolvedValueOnce({ data: { data: { planName: 'MakeIt' } } });
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(routerReplace).toHaveBeenCalledWith('/pricing'));
    expect(billingControllerConfirm).toHaveBeenCalledTimes(2);
  });

  it('navigates to /pricing when "Back to pricing" is pressed from the error state', async () => {
    const user = userEvent.setup();
    billingControllerConfirm.mockRejectedValue(new Error('network error'));

    renderCallback();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Back to pricing' })).toBeInTheDocument(),
    );
    await user.click(screen.getByRole('button', { name: 'Back to pricing' }));

    expect(routerReplace).toHaveBeenCalledWith('/pricing');
  });
});
