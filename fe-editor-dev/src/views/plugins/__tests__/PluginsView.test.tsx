import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const service = vi.hoisted(() => ({
  fetchShopPlugins: vi.fn(),
  fetchPluginVersions: vi.fn(),
  uploadPluginVersion: vi.fn(),
  uploadErrorMessage: vi.fn(() => 'Upload failed. Please try again.'),
}));
vi.mock('@/lib/services/runtimePlugin.service', () => service);
const currentUser = vi.hoisted(() => ({
  value: { shopId: 7 as number | undefined, shopName: 'acme', initials: 'AC', isLoading: false },
}));
vi.mock('@/hooks/useCurrentUser', () => ({ useCurrentUser: () => currentUser.value }));

const { localPluginRequestApi } = await import('@/lib/services/pluginRequest.service');

const { default: PluginsView } = await import('../PluginsView');

const version = (pluginId: string, v: string, name = 'Badge') => ({
  pluginId,
  version: v,
  sha256: 'abc',
  manifest: { id: pluginId, version: v, name },
  bundleUrl: `https://cdn/${pluginId}/${v}.js`,
  iconUrl: null,
  bundleSize: 2048,
  createdAt: '2026-11-30T00:00:00.000Z',
});

function renderView() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={queryClient}>
      <PluginsView />
    </QueryClientProvider>,
  );
  return { user };
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  currentUser.value = { shopId: 7, shopName: 'acme', initials: 'AC', isLoading: false };
});

describe('PluginsView — Installed', () => {
  it('shows a loading state while the plugins are read', () => {
    service.fetchShopPlugins.mockReturnValue(new Promise(() => {}));

    renderView();

    expect(screen.getByRole('status', { name: 'Loading plugins' })).toBeInTheDocument();
  });

  it("lists the shop's plugins with name, id, version and size", async () => {
    service.fetchShopPlugins.mockResolvedValue([
      version('acme.badge', '1.1.0', 'Badge'),
      version('acme.frame', '2.0.0', 'Photo frame'),
    ]);

    renderView();

    const badge = await screen.findByRole('button', { name: /Badge/ });
    expect(within(badge).getByText('acme.badge')).toBeInTheDocument();
    expect(within(badge).getByText('v1.1.0')).toBeInTheDocument();
    expect(within(badge).getByText(/2 KB/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Photo frame/ })).toBeInTheDocument();
  });

  it('says so when the shop has no plugins, leaving the actions to the header', async () => {
    service.fetchShopPlugins.mockResolvedValue([]);

    renderView();

    expect(await screen.findByText('No plugins yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Upload version' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Request a plugin' })).toHaveLength(1);
  });

  it('shows an error with Retry, which reads the plugins again', async () => {
    service.fetchShopPlugins.mockRejectedValueOnce(new Error('network'));
    service.fetchShopPlugins.mockResolvedValueOnce([version('acme.badge', '1.1.0')]);
    const { user } = renderView();

    await user.click(await screen.findByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('button', { name: /Badge/ })).toBeInTheDocument();
  });

  it("opens a plugin's versions, newest marked as latest", async () => {
    service.fetchShopPlugins.mockResolvedValue([version('acme.badge', '1.1.0')]);
    service.fetchPluginVersions.mockResolvedValue([
      version('acme.badge', '1.1.0'),
      version('acme.badge', '1.0.0'),
    ]);
    const { user } = renderView();

    await user.click(await screen.findByRole('button', { name: /Badge/ }));

    const dialog = await screen.findByRole('dialog', { name: 'Badge' });
    expect(service.fetchPluginVersions).toHaveBeenCalledWith('acme.badge');
    const rows = await within(dialog).findAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('v1.1.0')).toBeInTheDocument();
    expect(within(rows[0]).getByText('Latest')).toBeInTheDocument();
    expect(within(rows[1]).queryByText('Latest')).not.toBeInTheDocument();
  });
});

describe('PluginsView — Upload version', () => {
  it('opens the upload dialog from the header', async () => {
    service.fetchShopPlugins.mockResolvedValue([version('acme.badge', '1.1.0')]);
    const { user } = renderView();

    await user.click(screen.getByRole('button', { name: 'Upload version' }));

    expect(
      await screen.findByRole('dialog', { name: 'Upload plugin version' }),
    ).toBeInTheDocument();
  });
});

describe('PluginsView — My requests', () => {
  it('lists the shop requests with their status, and opens one', async () => {
    service.fetchShopPlugins.mockResolvedValue([]);
    await localPluginRequestApi(window.localStorage, 7).create({
      name: 'Star map',
      description: 'Draws the night sky for a date and place the buyer picks.',
      usedFor: 'buyer_personalization',
    });
    const { user } = renderView();

    await user.click(screen.getByRole('tab', { name: 'My requests' }));
    const row = await screen.findByRole('button', { name: /Star map/ });
    expect(within(row).getByText('Submitted')).toBeInTheDocument();

    await user.click(row);

    const dialog = await screen.findByRole('dialog', { name: 'Star map' });
    expect(within(dialog).getByText('Buyer personalization')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Draws the night sky for a date and place the buyer picks.'),
    ).toBeInTheDocument();
  });

  it('says so when the shop has sent no request', async () => {
    service.fetchShopPlugins.mockResolvedValue([]);
    const { user } = renderView();

    await user.click(screen.getByRole('tab', { name: 'My requests' }));

    expect(await screen.findByText('No requests yet')).toBeInTheDocument();
  });

  it('shows a sent request under My requests', async () => {
    service.fetchShopPlugins.mockResolvedValue([version('acme.badge', '1.1.0')]);
    const { user } = renderView();

    await user.click(screen.getByRole('button', { name: 'Request a plugin' }));
    const dialog = await screen.findByRole('dialog', { name: 'Request a plugin' });
    await user.type(within(dialog).getByLabelText('Name'), 'Star map');
    await user.type(
      within(dialog).getByLabelText('What should it do?'),
      'Draws the night sky for a date and place the buyer picks.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }));

    expect(await screen.findByRole('button', { name: /Star map/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'My requests' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('says the requests cannot be shown when the shop is not known', async () => {
    service.fetchShopPlugins.mockResolvedValue([]);
    currentUser.value = { shopId: undefined, shopName: '', initials: '', isLoading: false };
    const { user } = renderView();

    await user.click(screen.getByRole('tab', { name: 'My requests' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not tell which shop/i);
  });

  it('opens the request form empty again after it was cancelled', async () => {
    service.fetchShopPlugins.mockResolvedValue([]);
    const { user } = renderView();
    await user.click(screen.getByRole('button', { name: 'Request a plugin' }));
    let dialog = await screen.findByRole('dialog', { name: 'Request a plugin' });
    await user.type(within(dialog).getByLabelText('Name'), 'Draft');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Request a plugin' })).not.toBeInTheDocument(),
    );

    await user.click(screen.getByRole('button', { name: 'Request a plugin' }));

    dialog = await screen.findByRole('dialog', { name: 'Request a plugin' });
    expect(within(dialog).getByLabelText('Name')).toHaveValue('');
  });
});
