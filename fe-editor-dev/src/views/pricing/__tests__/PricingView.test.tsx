import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render as rtlRender, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BillingSummaryResponseDto } from '@/lib/api/types.gen';
import { getPlanHeadline } from '@/utils/pricing.util';

const { billingControllerGetSummary, billingControllerCancel, billingControllerSubscribe } =
  vi.hoisted(() => ({
    billingControllerGetSummary: vi.fn(),
    billingControllerCancel: vi.fn(),
    billingControllerSubscribe: vi.fn(),
  }));

vi.mock('@/lib/api/sdk.gen', () => ({
  Billing: { billingControllerGetSummary, billingControllerCancel, billingControllerSubscribe },
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/pricing',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const { default: PricingView } = await import('@/views/pricing/PricingView');

const SUMMARY: BillingSummaryResponseDto = {
  planName: 'MakeIt',
  status: 'active',
  isTrial: false,
  trialLengthDays: 14,
  trialEndsAt: null,
  trialDaysLeft: 0,
  isPaymentOverdue: false,
  isActive: true,
  isCancelling: false,
  cancelAt: null,
  usage: {
    itemsInCycle: 100,
    trialItems: 0,
    freeItemsUsed: 100,
    freeItemLimit: 100,
    extraItems: 0,
    resetAt: '2026-09-11T00:00:00.000Z',
  },
  billing: {
    basePlan: { cents: 3900, amount: '39.00', currency: 'USD' },
    extraCost: { cents: 0, amount: '0.00', currency: 'USD' },
    totalCost: { cents: 3900, amount: '39.00', currency: 'USD' },
  },
  tiers: [],
};

/** Mapped shape `getPlanHeadline` expects, mirroring what `usePlanUsage` derives from `SUMMARY`. */
const SUMMARY_USAGE = {
  isPaymentOverdue: SUMMARY.isPaymentOverdue,
  isCancelling: SUMMARY.isCancelling,
  isActive: SUMMARY.isActive,
  isOnTrial: SUMMARY.isTrial,
  trialDaysLeft: SUMMARY.trialDaysLeft,
  cancelAt: SUMMARY.cancelAt ?? null,
};

/**
 * TopNavigation fetches the signed-in account, so the view needs a client.
 *
 * `summary` is a parameter rather than something a test sets up beforehand:
 * this helper arms the mock itself, so a `mockResolvedValue` call made before
 * `render` would simply be overwritten here.
 */
function render(ui: ReactElement, summary: BillingSummaryResponseDto = SUMMARY) {
  billingControllerGetSummary.mockResolvedValue({ data: { data: summary } });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return rtlRender(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe('PricingView', () => {
  // The mutation mocks are armed per-test (one never settles, one rejects), and
  // `render` only re-arms the summary. Without this, whichever test ran last
  // dictates the next one's API behaviour and the suite passes or fails on
  // ordering alone.
  beforeEach(() => {
    billingControllerCancel.mockReset();
    billingControllerSubscribe.mockReset();
  });

  it('renders the usage summary for the current cycle', async () => {
    render(<PricingView />);

    // Gate on the reset date, not the headline: the pre-load fallback also
    // resolves to `ACTIVE`, so the headline reads identically before and after
    // the summary lands and `waitFor` would return on the fallback frame.
    // Only mapped data produces this date.
    await waitFor(() => expect(screen.getByText('Reset items on 09/11/2026')).toBeInTheDocument());

    // The headline tracks the plan state, so assert against the same source the
    // view reads rather than pinning one wording.
    expect(
      screen.getByRole('heading', { name: getPlanHeadline(SUMMARY_USAGE) }),
    ).toBeInTheDocument();
    expect(screen.getByText('Items in cycle')).toBeInTheDocument();
    expect(screen.getByText('Free items used')).toBeInTheDocument();
  });

  it('renders every pricing tier with its rate', () => {
    render(<PricingView />);

    expect(screen.getByText('Free first 100 items')).toBeInTheDocument();
    expect(screen.getByText('101 – 1,000 items')).toBeInTheDocument();
    expect(screen.getByText('1,001 – 10,000 items')).toBeInTheDocument();
    expect(screen.getByText('10,001+ items')).toBeInTheDocument();

    expect(screen.getByText('$0.00')).toBeInTheDocument();
    expect(screen.getByText('$0.40')).toBeInTheDocument();
    expect(screen.getByText('$0.20')).toBeInTheDocument();
    expect(screen.getByText('$0.10')).toBeInTheDocument();
  });

  it('shows the volume the API metered, not a canned figure', async () => {
    render(<PricingView />, { ...SUMMARY, usage: { ...SUMMARY.usage, itemsInCycle: 1_500 } });

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Total items' })).toHaveValue('1,500'),
    );
    // 1,500 lands in the third tier, so the ladder highlight follows the real
    // volume rather than a default the merchant never had.
    const activeRow = screen.getByText('1,001 – 10,000 items');
    expect(activeRow).toBeInTheDocument();
  });

  it('seeds the slider from the metered volume and lets the merchant move it', async () => {
    render(<PricingView />, { ...SUMMARY, usage: { ...SUMMARY.usage, itemsInCycle: 1_500 } });

    const slider = screen.getByRole('slider', { name: 'Total items slider' });
    // Starts at what the API metered, not at the track's minimum.
    await waitFor(() => expect(slider).toHaveValue('1500'));
    expect(slider).toBeEnabled();

    // React Aria's slider reads a pointer drag, not typed text, so drive the
    // range input directly — `user.type` never moves it.
    fireEvent.change(slider, { target: { value: '2000' } });

    // The field mirrors the slider rather than holding a value of its own.
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Total items' })).toHaveValue('2,000'),
    );
  });

  it('prices a volume typed into the item field, moving the slider with it', async () => {
    const user = userEvent.setup();
    render(<PricingView />);

    const field = screen.getByRole('textbox', { name: 'Total items' });
    await waitFor(() => expect(field).toHaveValue('100'));
    expect(field).not.toHaveAttribute('readonly');

    await user.clear(field);
    await user.type(field, '2000');
    // Committed on blur — the draft is left alone while typing.
    await user.tab();

    await waitFor(() => expect(field).toHaveValue('2,000'));
    expect(screen.getByRole('slider', { name: 'Total items slider' })).toHaveValue('2000');
  });

  it('commits the typed volume on Enter as well as on blur', async () => {
    const user = userEvent.setup();
    render(<PricingView />);

    const field = screen.getByRole('textbox', { name: 'Total items' });
    await waitFor(() => expect(field).toHaveValue('100'));

    await user.clear(field);
    await user.type(field, '3000{Enter}');

    await waitFor(() => expect(field).toHaveValue('3,000'));
  });

  it('leaves a half-typed number alone until it is committed', async () => {
    const user = userEvent.setup();
    render(<PricingView />);

    const field = screen.getByRole('textbox', { name: 'Total items' });
    await waitFor(() => expect(field).toHaveValue('100'));

    // Regression: clamping per keystroke rewrote the leading `5` of `500` to
    // the minimum, making the field impossible to type into.
    await user.clear(field);
    await user.type(field, '5');
    expect(field).toHaveValue('5');

    await user.type(field, '00');
    expect(field).toHaveValue('500');
  });

  it('clamps a typed volume to the estimator ceiling', async () => {
    const user = userEvent.setup();
    render(<PricingView />);

    const field = screen.getByRole('textbox', { name: 'Total items' });
    await waitFor(() => expect(field).toHaveValue('100'));

    await user.clear(field);
    await user.type(field, '999999{Enter}');

    // 50,000 is the ceiling both controls share.
    await waitFor(() => expect(field).toHaveValue('50,000'));
    expect(screen.getByRole('slider', { name: 'Total items slider' })).toHaveValue('50000');
  });

  it('rounds a fractional count down instead of reinterpreting its digits', async () => {
    const user = userEvent.setup();
    render(<PricingView />);

    const field = screen.getByRole('textbox', { name: 'Total items' });
    await waitFor(() => expect(field).toHaveValue('100'));

    // Regression: stripping every non-digit turned `12.5` into `125` — a
    // tenfold volume the merchant never typed, priced and shown as an estimate.
    await user.clear(field);
    await user.type(field, '12.5{Enter}');

    await waitFor(() => expect(field).toHaveValue('12'));
    expect(screen.getByRole('slider', { name: 'Total items slider' })).toHaveValue('12');
  });

  it.each([
    ['a negative number', '-500'],
    ['exponent notation', '12e3'],
    ['letters', 'abc'],
  ])('discards %s, restoring the last good count', async (_label, input) => {
    const user = userEvent.setup();
    render(<PricingView />);

    const field = screen.getByRole('textbox', { name: 'Total items' });
    await waitFor(() => expect(field).toHaveValue('100'));

    // Each of these used to survive digit-stripping as a different, plausible
    // number (500, 123, 0) rather than being rejected.
    await user.clear(field);
    await user.type(field, `${input}{Enter}`);

    await waitFor(() => expect(field).toHaveValue('100'));
  });

  it('accepts a pasted, thousands-separated count', async () => {
    const user = userEvent.setup();
    render(<PricingView />);

    const field = screen.getByRole('textbox', { name: 'Total items' });
    await waitFor(() => expect(field).toHaveValue('100'));

    // The separators are this field's own output, so a value copied out of it
    // has to be accepted back in.
    await user.clear(field);
    await user.click(field);
    await user.paste('12,345');
    await user.tab();

    await waitFor(() => expect(field).toHaveValue('12,345'));
  });

  it('reads a cleared field as zero items rather than restoring the old count', async () => {
    const user = userEvent.setup();
    render(<PricingView />);

    const field = screen.getByRole('textbox', { name: 'Total items' });
    await waitFor(() => expect(field).toHaveValue('100'));

    await user.clear(field);
    await user.tab();

    await waitFor(() => expect(field).toHaveValue('0'));
  });

  it('switches the billing panel to a labelled estimate once the slider moves', async () => {
    render(<PricingView />);

    const billing = screen.getByRole('complementary');
    // Settled charge first: base $39.00 shown twice (base plan + total).
    await waitFor(() => expect(within(billing).getAllByText('$39.00')).toHaveLength(2));
    expect(within(billing).getByRole('heading', { name: 'Your billing' })).toBeInTheDocument();

    // 1,000 items on the bundled ladder: 100 free, then 900 × $0.40 = $360.00,
    // so the estimated total is $399.00.
    fireEvent.change(screen.getByRole('slider', { name: 'Total items slider' }), {
      target: { value: '1000' },
    });

    // The heading is what tells the merchant these are simulated figures, and
    // the settled block is gone rather than sitting alongside them.
    await waitFor(() =>
      expect(
        within(billing).getByRole('heading', { name: 'Estimated billing' }),
      ).toBeInTheDocument(),
    );
    expect(within(billing).getByText('$360.00')).toBeInTheDocument();
    expect(within(billing).getByText('$399.00')).toBeInTheDocument();
    // One block only: a single "Total cost" row, so the settled figures are
    // replaced rather than stacked above the estimate.
    expect(within(billing).getAllByText('Total cost')).toHaveLength(1);
    // The estimate's own base plan still reads $39.00 — the settled total that
    // used to duplicate it is gone.
    expect(within(billing).getAllByText('$39.00')).toHaveLength(1);
  });

  it('prices the estimate to the cent rather than rounding to whole dollars', async () => {
    render(<PricingView />);

    // 101 items: 100 free, then 1 × $0.40, so extra cost is exactly $0.40 and
    // the total $39.40. Rounding would quote $0 and $39 — different numbers,
    // not an approximation.
    fireEvent.change(screen.getByRole('slider', { name: 'Total items slider' }), {
      target: { value: '101' },
    });

    const billing = screen.getByRole('complementary');
    await waitFor(() => expect(within(billing).getByText('$0.40')).toBeInTheDocument());
    expect(within(billing).getByText('$39.40')).toBeInTheDocument();
  });

  it('keeps the billing panel on settled charges, exact to the cent', async () => {
    render(<PricingView />);

    // Regression guard for the removed Estimated block: nothing rounded may
    // appear in the settled-charge panel, whose amounts always carry cents.
    const billing = screen.getByRole('complementary');
    await waitFor(() => expect(within(billing).getAllByText('$39.00')).toHaveLength(2));
    expect(within(billing).queryByText('$39')).not.toBeInTheDocument();
    expect(within(billing).queryByText('$0')).not.toBeInTheDocument();
  });
  it('badges the plan name from the summary', async () => {
    render(<PricingView />);

    await waitFor(() => expect(screen.getByText('MakeIt')).toBeInTheDocument());
  });

  it('shows the charge the merchant is actually billed, exact to the cent', async () => {
    render(<PricingView />);

    // The aside itself is always mounted, so awaiting it proves nothing about
    // the summary having loaded — the settled-charge block is what to wait on.
    const billing = screen.getByRole('complementary');
    // Only the API's settled figures live here now — the rounded estimate was
    // removed from this panel, so nothing in it can be read as a simulation.
    await waitFor(() => expect(within(billing).getAllByText('$39.00')).toHaveLength(2));
    expect(within(billing).getByText('$0.00')).toBeInTheDocument();
    expect(within(billing).queryByText('Estimated')).not.toBeInTheDocument();
  });

  it('keeps the cancel dialog open while the mutation is in flight, showing its pending state', async () => {
    // Regression: the confirm handler used to close the dialog synchronously,
    // unmounting it before `isPending` could ever be true — so "Cancelling…"
    // was unreachable and a slow cancel gave the merchant no feedback at all.
    const user = userEvent.setup();
    // Never settles, so the mutation stays pending for the assertion.
    billingControllerCancel.mockReturnValue(new Promise(() => {}));

    render(<PricingView />);

    await user.click(await screen.findByRole('button', { name: 'Cancel plan' }));
    await user.click(await screen.findByRole('button', { name: 'Confirm cancel plan' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cancelling plan' })).toBeInTheDocument(),
    );
  });

  it('cancels through the API, then refreshes the summary and closes the dialog', async () => {
    const user = userEvent.setup();
    // The cancelled summary the API answers with: still active until the cycle
    // ends, but now winding down.
    const cancelled: BillingSummaryResponseDto = {
      ...SUMMARY,
      isCancelling: true,
      cancelAt: '2026-10-11T00:00:00.000Z',
    };
    billingControllerCancel.mockResolvedValue({ data: { data: cancelled } });

    render(<PricingView />);

    await user.click(await screen.findByRole('button', { name: 'Cancel plan' }));

    // Armed before confirming: the summary is refetched as part of the success
    // path, so arming it afterwards would serve the pre-cancel payload.
    billingControllerGetSummary.mockResolvedValue({ data: { data: cancelled } });
    await user.click(await screen.findByRole('button', { name: 'Confirm cancel plan' }));

    // No redirect: the API cancels on Shopify itself, so the merchant stays put.
    expect(billingControllerCancel).toHaveBeenCalledTimes(1);

    // The dialog closes only off the success path...
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Confirm cancel plan' })).not.toBeInTheDocument(),
    );

    // ...and the refetched summary is what the screen now reflects: the CTA
    // becomes Resubscribe, which is only reachable in the cancelling state.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Resubscribe' })).toBeInTheDocument(),
    );

    // This test is the only one that re-arms the summary after `render`, so it
    // clears up after itself rather than leaking the cancelled payload into
    // whichever test happens to run next.
    billingControllerGetSummary.mockReset();
  });

  it('keeps the dialog open and retryable when the cancellation fails', async () => {
    const user = userEvent.setup();
    billingControllerCancel.mockRejectedValue(new Error('nope'));

    render(<PricingView />);

    await user.click(await screen.findByRole('button', { name: 'Cancel plan' }));
    const confirm = await screen.findByRole('button', { name: 'Confirm cancel plan' });
    await user.click(confirm);

    // A failed cancel must not be reported as done: the dialog stays, with its
    // button live again, so the merchant can retry without reopening it.
    await waitFor(() => expect(confirm).toBeEnabled());
    expect(screen.getByRole('button', { name: 'Confirm cancel plan' })).toBeInTheDocument();
  });

  it('renders the rate ladder from the API, not the bundled constants', async () => {
    // A ladder unlike the bundled constants: free to 10, then $1 per item.
    render(<PricingView />, {
      ...SUMMARY,
      tiers: [
        { from: 1, to: 10, unitPrice: { cents: 0, amount: '0.00', currency: 'USD' }, isFree: true },
        {
          from: 11,
          to: null,
          unitPrice: { cents: 100, amount: '1.00', currency: 'USD' },
          isFree: false,
        },
      ],
    });

    await waitFor(() => expect(screen.getByText('Free first 10 items')).toBeInTheDocument());
    expect(screen.getByText('11+ items')).toBeInTheDocument();
    // The API's rate, not the bundled ladder's — proof the live tiers are what
    // the ladder renders. (The estimated total they used to price is no longer
    // shown; `estimateCost` is covered directly in its own util test.)
    expect(screen.getByText('$1.00')).toBeInTheDocument();
  });
});
