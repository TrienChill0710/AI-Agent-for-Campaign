import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BillingHistoryItemResponseDto } from '@/lib/api/types.gen';

const { billingControllerGetHistory } = vi.hoisted(() => ({
  billingControllerGetHistory: vi.fn(),
}));

vi.mock('@/lib/api/sdk.gen', () => ({
  Billing: { billingControllerGetHistory },
}));

const { default: PricingBillingHistory } = await import(
  '@/components/pricing/PricingBillingHistory'
);

function item(
  overrides: Partial<BillingHistoryItemResponseDto> = {},
): BillingHistoryItemResponseDto {
  return {
    id: 11,
    periodStart: '2026-08-24T15:13:13.000Z',
    periodEnd: '2026-09-23T15:13:13.000Z',
    itemsInCycle: 102,
    trialItems: 0,
    freeItems: 100,
    extraItems: 2,
    basePlan: { cents: 3900, amount: '39.00', currency: 'USD' },
    extraCost: { cents: 80, amount: '0.80', currency: 'USD' },
    totalCost: { cents: 3980, amount: '39.80', currency: 'USD' },
    ...overrides,
  };
}

/** Matches the generated type: array of `{ data, message, timestamp }` envelopes. */
function nestedPage(items: BillingHistoryItemResponseDto[]) {
  return { data: [{ data: items, message: 'Success', timestamp: '2026-08-31T00:00:00.000Z' }] };
}

function renderHistory() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(PricingBillingHistory),
    ),
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('PricingBillingHistory', () => {
  it('renders rows from the doubly-nested envelope shape the API returns', async () => {
    billingControllerGetHistory.mockResolvedValue({
      data: {
        ...nestedPage([item()]),
        pagination: {
          limit: 10,
          currentPage: 1,
          nextPage: 2,
          previousPage: 1,
          totalRecords: 1,
          totalPages: 1,
        },
      },
    });

    renderHistory();

    await waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument());
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(2); // header + 1 data row
    expect(within(rows[1]).getByText('102')).toBeInTheDocument();
    expect(within(rows[1]).getByText('2')).toBeInTheDocument();
    // Exact cents, never rounded — the merchant's Shopify receipt says $39.80,
    // so this table must too.
    expect(within(rows[1]).getByText('$39.80')).toBeInTheDocument();
  });

  it('renders a row whose counts and money the payload omitted', async () => {
    // The unwrapper admits anything carrying an `id`, so a partial row does
    // reach the table. The counts render through `.toLocaleString()`, which
    // throws on `undefined` and would blank the whole history section.
    const partial = {
      id: 12,
      periodStart: '2026-08-24T15:13:13.000Z',
      periodEnd: '2026-09-23T15:13:13.000Z',
    } as BillingHistoryItemResponseDto;

    billingControllerGetHistory.mockResolvedValue({
      data: {
        ...nestedPage([partial]),
        pagination: {
          limit: 10,
          currentPage: 1,
          nextPage: 1,
          previousPage: 1,
          totalRecords: 1,
          totalPages: 1,
        },
      },
    });

    renderHistory();

    await waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument());
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(2);
    expect(within(rows[1]).getAllByText('0')).toHaveLength(2);
    expect(within(rows[1]).getByText('$0.00')).toBeInTheDocument();
  });

  it('shows the empty state distinctly from loading, when there are no records', async () => {
    billingControllerGetHistory.mockResolvedValue({
      data: {
        data: [],
        pagination: {
          limit: 10,
          currentPage: 1,
          nextPage: 1,
          previousPage: 1,
          totalRecords: 0,
          totalPages: 0,
        },
      },
    });

    renderHistory();

    await waitFor(() => expect(screen.getByText('No charges yet')).toBeInTheDocument());
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows a section-local error with Retry, without crashing the rest of the page', async () => {
    const user = userEvent.setup();
    billingControllerGetHistory.mockRejectedValue(new Error('network error'));

    renderHistory();

    await waitFor(() =>
      expect(screen.getByText("We couldn't load your billing history.")).toBeInTheDocument(),
    );
    const retryButton = screen.getByRole('button', { name: 'Retry' });

    billingControllerGetHistory.mockResolvedValueOnce({
      data: {
        ...nestedPage([item()]),
        pagination: {
          limit: 10,
          currentPage: 1,
          nextPage: 2,
          previousPage: 1,
          totalRecords: 1,
          totalPages: 1,
        },
      },
    });
    await user.click(retryButton);

    await waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument());
  });

  it('refires the query with new params on page change', async () => {
    const user = userEvent.setup();
    const items = Array.from({ length: 15 }, (_, i) => item({ id: i + 1 }));
    billingControllerGetHistory.mockImplementation(
      async ({ query }: { query?: { page?: number; limit?: number } }) => ({
        data: {
          ...nestedPage(items.slice(0, 10)),
          pagination: {
            limit: query?.limit ?? 10,
            currentPage: query?.page ?? 1,
            nextPage: 2,
            previousPage: 1,
            totalRecords: 15,
            totalPages: 2,
          },
        },
      }),
    );

    renderHistory();

    await waitFor(() => expect(screen.getByRole('table')).toBeInTheDocument());
    expect(billingControllerGetHistory).toHaveBeenCalledWith(
      expect.objectContaining({ query: { page: 1, limit: 10 } }),
    );

    await user.click(screen.getByRole('button', { name: '2' }));

    await waitFor(() =>
      expect(billingControllerGetHistory).toHaveBeenCalledWith(
        expect.objectContaining({ query: { page: 2, limit: 10 } }),
      ),
    );
  });
});
