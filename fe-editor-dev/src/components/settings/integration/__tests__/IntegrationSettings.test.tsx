import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FioraConnection } from '@/lib/services/fiora.service';

const service = vi.hoisted(() => ({
  fetchFioraConnection: vi.fn(),
  startFioraConnect: vi.fn(),
  launchFiora: vi.fn(),
  disconnectFiora: vi.fn(),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn(), warn: vi.fn() }));
const publish = vi.hoisted(() => vi.fn(() => Promise.resolve(true)));

vi.mock('@/lib/services/fiora.service', () => service);
vi.mock('@/components/system/Toast/Toast', () => ({ default: toast }));
vi.mock('@/hooks/assets/useConfirmDelete', () => ({
  useConfirmDelete: () => ({ confirm: vi.fn(), close: vi.fn() }),
}));
vi.mock('@/utils/fiora-link-channel.util', () => ({
  publishFioraLinkChange: publish,
  subscribeFioraLinkChanges: vi.fn(() => () => {}),
}));
vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ shopDomain: 'pawprint.myshopify.com', isLoading: false }),
}));
vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const { default: IntegrationSettings } = await import(
  '@/components/settings/integration/IntegrationSettings'
);

const NOT_CONNECTED: FioraConnection = { connected: false, fioraEmail: null, connectedAt: null };
const CONNECTED: FioraConnection = {
  connected: true,
  fioraEmail: 'linh.nguyen@gmail.com',
  connectedAt: '2026-12-01T00:00:00Z',
};
const CONNECTED_WITH_FIGURES: FioraConnection = {
  ...CONNECTED,
  makeitEmail: 'owner@pawprint.com',
  credits: { spent: 1800, total: 2000 },
  plan: { name: 'Pro', priceCents: 3900 },
  trialBonus: 'claimed',
  trialBonusCredits: 0,
  activeCampaigns: 3,
};

let client: QueryClient;
const renderSettings = () => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <IntegrationSettings />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  vi.restoreAllMocks();
  for (const fn of Object.values(service)) fn.mockReset();
  for (const fn of Object.values(toast)) fn.mockReset();
  publish.mockClear();
});

describe('Setting → Integration, MakeIt side (P05 §4) on the real link API', () => {
  it('Not connected: shop + "Not connected", intro; Connect Fiora opens the connect flow in a new tab', async () => {
    service.fetchFioraConnection.mockResolvedValue(NOT_CONNECTED);
    service.startFioraConnect.mockResolvedValue(
      'https://fiora.test/oauth/authorize?client_id=makeit',
    );
    const tab = {
      closed: false,
      opener: {},
      close: vi.fn(),
      focus: vi.fn(),
      location: { href: '' },
    };
    const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    renderSettings();

    expect(await screen.findByText('Not connected')).toBeVisible();
    expect(screen.getByText('pawprint.myshopify.com')).toBeVisible();
    expect(screen.getByText('Power Your POD Creativity with Fiora')).toBeVisible();
    expect(screen.queryByText('Connected')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Connect Fiora' }));
    expect(open).toHaveBeenCalledWith('', '_blank');
    await waitFor(() =>
      expect(tab.location.href).toBe('https://fiora.test/oauth/authorize?client_id=makeit'),
    );
  });

  it('Connected: badge, linked Fiora email, Open Fiora launches Fiora signed in', async () => {
    service.fetchFioraConnection.mockResolvedValue(CONNECTED);
    service.launchFiora.mockResolvedValue('https://fiora.test/auth/makeit?code=one-use');
    const tab = { opener: {}, close: vi.fn(), location: { href: '' } };
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    renderSettings();

    expect(await screen.findByText('Connected')).toBeVisible();
    expect(screen.getAllByText('linh.nguyen@gmail.com')[0]).toBeVisible();
    // The API has no Fiora figures yet — the cards still show, with the defaults (0/0, first-link
    // bonus, Free plan).
    const credit = screen.getByRole('region', { name: 'Credit balance' });
    expect(within(credit).getByText('0%')).toBeVisible();
    const linked = screen.getByRole('region', { name: 'Linked account' });
    expect(within(linked).getByText('linh.nguyen@gmail.com')).toBeVisible();
    expect(within(linked).getByText('+100 trial credits')).toBeVisible();
    expect(within(linked).getByText('Free')).toBeVisible();
    expect(within(linked).getByText('$0 / mo')).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Open Fiora' }));
    await waitFor(() =>
      expect(tab.location.href).toBe('https://fiora.test/auth/makeit?code=one-use'),
    );
  });

  it('Connected with the P05 figures: Credit balance (≤ 10% → warning) and linked account card', async () => {
    service.fetchFioraConnection.mockResolvedValue(CONNECTED_WITH_FIGURES);
    renderSettings();

    const credit = await screen.findByRole('region', { name: 'Credit balance' });
    expect(within(credit).getByText('90%')).toHaveAttribute('data-low', 'true');
    expect(within(credit).getByText('Only 10% credit left!')).toBeVisible();
    const linked = screen.getByRole('region', { name: 'Linked account' });
    expect(within(linked).getByText('Pro')).toBeVisible();
    expect(within(linked).getByText('$39 / mo')).toBeVisible();
    expect(within(linked).getByText('Already claimed')).toBeVisible();
    // Left side: the MakeIt account email from Fiora (`makeitEmail`), not the shop domain.
    expect(screen.getByText('owner@pawprint.com')).toBeVisible();
    expect(screen.queryByText('pawprint.myshopify.com')).toBeNull();
  });

  it('Fiora figures without a plan: credit + trial bonus from Fiora, plan falls back to Free', async () => {
    service.fetchFioraConnection.mockResolvedValue({
      ...CONNECTED,
      makeitEmail: 'owner@pawprint.com',
      credits: { spent: 1, total: 200 },
      trialBonus: 'granted',
      trialBonusCredits: 100,
      activeCampaigns: 0,
    });
    renderSettings();

    const credit = await screen.findByRole('region', { name: 'Credit balance' });
    expect(within(credit).getByText('<1%')).toBeVisible();
    const linked = screen.getByRole('region', { name: 'Linked account' });
    expect(within(linked).getByText('+100 trial credits')).toBeVisible();
    expect(within(linked).getByText('Fiora Subscription')).toBeVisible();
    expect(within(linked).getByText('Free')).toBeVisible();
  });

  it('§7 Disconnect: dialog → Disconnect Fiora → unlinked, other tabs told, "Disconnected with Fiora"', async () => {
    service.fetchFioraConnection.mockResolvedValue(CONNECTED_WITH_FIGURES);
    service.disconnectFiora.mockResolvedValue(undefined);
    renderSettings();

    await userEvent.click(await screen.findByRole('button', { name: 'Disconnect' }));
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(
        'unlink Fiora (linh.nguyen@gmail.com) from MakeIt (owner@pawprint.com).',
      ),
    ).toBeVisible();
    expect(within(dialog).getByText('3 active campaigns affected')).toBeVisible();

    service.fetchFioraConnection.mockResolvedValue(NOT_CONNECTED);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Disconnect Fiora' }));
    await waitFor(() => expect(service.disconnectFiora).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Disconnected with Fiora'));
    expect(publish).toHaveBeenCalled();
    expect(await screen.findByText('Not connected')).toBeVisible();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('§7 without a campaign count: "MakeIt will no longer use your Fiora Flows"; Cancel keeps the link', async () => {
    service.fetchFioraConnection.mockResolvedValue(CONNECTED);
    renderSettings();
    await userEvent.click(await screen.findByRole('button', { name: 'Disconnect' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('MakeIt will no longer use your Fiora Flows')).toBeVisible();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(service.disconnectFiora).not.toHaveBeenCalled();
  });

  it('another tab disconnects while the dialog is open → the dialog closes', async () => {
    service.fetchFioraConnection.mockResolvedValue(CONNECTED);
    renderSettings();
    await userEvent.click(await screen.findByRole('button', { name: 'Disconnect' }));
    expect(await screen.findByRole('dialog')).toBeVisible();

    service.fetchFioraConnection.mockResolvedValue(NOT_CONNECTED);
    await act(() => client.invalidateQueries());
    expect(await screen.findByText('Not connected')).toBeVisible();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
