import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthorizeInfo } from '@/lib/services/partnerAuthorize.service';

const QUERY = 'client_id=fiora-client&redirect_uri=https%3A%2F%2Ffiora.test%2Fcb&state=st-1';

const mocks = vi.hoisted(() => ({
  searchParams: { current: new URLSearchParams() },
  cookies: { current: {} as Record<string, string | undefined> },
  removeCookie: vi.fn(),
  fetchAuthorizeInfo: vi.fn(),
  submitConsent: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => mocks.searchParams.current,
}));

vi.mock('@/hooks/useCookies.hook', () => ({
  default: () => ({
    getCookie: (name: string) => mocks.cookies.current[name],
    removeCookie: mocks.removeCookie,
  }),
}));

vi.mock('@/lib/services/partnerAuthorize.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/services/partnerAuthorize.service')>()),
  fetchAuthorizeInfo: mocks.fetchAuthorizeInfo,
  submitConsent: mocks.submitConsent,
}));

const { default: PartnerAuthorizeView } = await import('@/views/auth/PartnerAuthorizeView');

const fioraInfo: AuthorizeInfo = {
  appName: 'Fiora',
  logoUrl: null,
  description: null,
  scopes: ['shop:read', 'libraries:read'],
  shop: { id: 4, shopDomain: 'demo.myshopify.com', email: 'jane.doe@demo.test' },
  isFiora: true,
  linkedElsewhere: null,
};

const location = { assign: vi.fn(), replace: vi.fn(), pathname: '/oauth/authorize', search: '' };
const originalLocation = Object.getOwnPropertyDescriptor(window, 'location');

beforeEach(() => {
  mocks.searchParams.current = new URLSearchParams(QUERY);
  mocks.cookies.current = { SESSION: 'token' };
  location.search = `?${QUERY}`;
  Object.defineProperty(window, 'location', { configurable: true, value: location });
});

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
  if (originalLocation) Object.defineProperty(window, 'location', originalLocation);
});

function renderView() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(PartnerAuthorizeView),
    ),
  );
}

const approveButton = () => screen.getByRole('button', { name: 'Approve & Connect' });

describe('PartnerAuthorizeView', () => {
  it('asks be-editor about the request from the query string', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({ status: 'ready', info: fioraInfo });
    renderView();

    await screen.findByRole('heading');
    expect(mocks.fetchAuthorizeInfo).toHaveBeenCalledWith({
      clientId: 'fiora-client',
      redirectUri: 'https://fiora.test/cb',
      state: 'st-1',
    });
  });

  it('shows the Fiora screen with the spec copy and the account email', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({ status: 'ready', info: fioraInfo });
    renderView();

    expect(
      await screen.findByRole('heading', {
        name: 'Authorize “Fiora AI Studio” to access your MakeIt store?',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('jane.doe@demo.test')).toBeInTheDocument();
    expect(screen.getByText('JD')).toBeInTheDocument();
    expect(
      screen.getByText('Fiora AI Studio is requesting the following permissions:'),
    ).toBeInTheDocument();
    for (const [title, description] of [
      ['Sync creative assets', 'Send selected cliparts, thumbnails to MakeIt.'],
      [
        'Publish and update Flows',
        'Make your Fiora Flows available as effects in the MakeIt Artwork Editor.',
      ],
      [
        'Bring Fiora Flow results to your storefront',
        'Display AI-generated previews to customers and create final artwork for their orders.',
      ],
    ]) {
      expect(screen.getByText(title)).toBeInTheDocument();
      expect(screen.getByText(description)).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    expect(approveButton()).toBeEnabled();
    // The scope list belongs to the generic screen only.
    expect(screen.queryByText('View your shop details')).not.toBeInTheDocument();
  });

  it('leaves the email line out when the shop has no email', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({
      status: 'ready',
      info: { ...fioraInfo, shop: { ...fioraInfo.shop, email: null } },
    });
    renderView();

    await screen.findByRole('heading');
    expect(screen.queryByText('JD')).not.toBeInTheDocument();
    expect(screen.queryByText('jane.doe@demo.test')).not.toBeInTheDocument();
  });

  it('blocks Approve when the shop is linked to another Fiora account', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({
      status: 'ready',
      info: { ...fioraInfo, linkedElsewhere: { maskedEmail: 'jo***@x.com' } },
    });
    renderView();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The target account (jo***@x.com) is already linked to another account. Please disconnect it first before linking.',
    );
    expect(approveButton()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  });

  it('approves and follows the redirect back to the partner', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({ status: 'ready', info: fioraInfo });
    mocks.submitConsent.mockResolvedValue('https://fiora.test/cb?code=c1&state=st-1');
    renderView();

    await userEvent.click(await screen.findByRole('button', { name: 'Approve & Connect' }));

    await waitFor(() =>
      expect(location.assign).toHaveBeenCalledWith('https://fiora.test/cb?code=c1&state=st-1'),
    );
    expect(mocks.submitConsent).toHaveBeenCalledWith(
      { clientId: 'fiora-client', redirectUri: 'https://fiora.test/cb', state: 'st-1' },
      'approve',
    );
  });

  it('shows the linked-elsewhere message when Approve gets 409', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({ status: 'ready', info: fioraInfo });
    mocks.submitConsent.mockRejectedValue({
      statusCode: 409,
      message: 'FIORA_SHOP_LINKED_ELSEWHERE',
      masked_email: 'jo***@x.com',
    });
    renderView();

    await userEvent.click(await screen.findByRole('button', { name: 'Approve & Connect' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The target account (jo***@x.com) is already linked to another account.',
    );
    expect(approveButton()).toBeDisabled();
    expect(location.assign).not.toHaveBeenCalled();
  });

  it('refetches the request for the masked email when the 409 has none', async () => {
    mocks.fetchAuthorizeInfo
      .mockResolvedValueOnce({ status: 'ready', info: fioraInfo })
      .mockResolvedValueOnce({
        status: 'ready',
        info: { ...fioraInfo, linkedElsewhere: { maskedEmail: 'jo***@x.com' } },
      });
    mocks.submitConsent.mockRejectedValue({ statusCode: 409, message: 'Conflict' });
    renderView();

    await userEvent.click(await screen.findByRole('button', { name: 'Approve & Connect' }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('The target account (jo***@x.com)'),
    );
    expect(mocks.fetchAuthorizeInfo).toHaveBeenCalledTimes(2);
  });

  it('Cancel closes the tab without any consent call', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({ status: 'ready', info: fioraInfo });
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});
    const { unmount } = renderView();
    await screen.findByRole('heading');

    vi.useFakeTimers();
    act(() => {
      screen.getByRole('button', { name: 'Cancel' }).click();
    });

    expect(close).toHaveBeenCalled();
    // The tab closed: the page goes away before the fallback fires.
    unmount();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(mocks.submitConsent).not.toHaveBeenCalled();
  });

  it('Cancel denies and follows the redirect when the tab stays open', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({ status: 'ready', info: fioraInfo });
    mocks.submitConsent.mockResolvedValue('https://fiora.test/cb?error=access_denied&state=st-1');
    vi.spyOn(window, 'close').mockImplementation(() => {});
    renderView();
    await screen.findByRole('heading');

    vi.useFakeTimers();
    act(() => {
      screen.getByRole('button', { name: 'Cancel' }).click();
    });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    vi.useRealTimers();

    await waitFor(() =>
      expect(location.assign).toHaveBeenCalledWith(
        'https://fiora.test/cb?error=access_denied&state=st-1',
      ),
    );
    expect(mocks.submitConsent).toHaveBeenCalledWith(expect.anything(), 'deny');
  });

  it('sends a logged-out user to login with this exact URL as the way back', async () => {
    mocks.cookies.current = {};
    renderView();

    await waitFor(() =>
      expect(location.replace).toHaveBeenCalledWith(
        `/login?callbackUrl=${encodeURIComponent(`/oauth/authorize?${QUERY}`)}`,
      ),
    );
    // No session: be-editor could only answer login_required.
    expect(mocks.fetchAuthorizeInfo).not.toHaveBeenCalled();
  });

  it('drops a stale session before sending the user to login', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({ status: 'login_required' });
    renderView();

    await waitFor(() => expect(location.replace).toHaveBeenCalled());
    expect(mocks.removeCookie).toHaveBeenCalledWith('SESSION', { path: '/' });
    expect(mocks.removeCookie).toHaveBeenCalledWith('REFRESH_TOKEN', { path: '/' });
  });

  it('shows a generic consent for other apps with their scopes', async () => {
    mocks.fetchAuthorizeInfo.mockResolvedValue({
      status: 'ready',
      info: {
        ...fioraInfo,
        appName: 'Acme Prints',
        logoUrl: 'https://cdn.test/acme.png',
        description: 'Print-on-demand for your store.',
        isFiora: false,
      },
    });
    renderView();

    expect(
      await screen.findByRole('heading', {
        name: 'Authorize “Acme Prints” to access your MakeIt store?',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Print-on-demand for your store.')).toBeInTheDocument();
    expect(screen.getByText('demo.myshopify.com')).toBeInTheDocument();
    expect(screen.getByText('View your shop details')).toBeInTheDocument();
    expect(screen.getByText('View your asset libraries')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeEnabled();
    expect(screen.queryByText('Sync creative assets')).not.toBeInTheDocument();
  });

  it('explains a request the API refuses', async () => {
    mocks.fetchAuthorizeInfo.mockRejectedValue({
      statusCode: 400,
      message: 'redirect_uri is not registered',
    });
    renderView();

    expect(await screen.findByText('redirect_uri is not registered')).toBeInTheDocument();
  });

  it('refuses a link without the OAuth parameters', () => {
    mocks.searchParams.current = new URLSearchParams('client_id=fiora-client');
    renderView();

    expect(
      screen.getByText('The link is missing client_id, redirect_uri or state.'),
    ).toBeInTheDocument();
    expect(mocks.fetchAuthorizeInfo).not.toHaveBeenCalled();
  });
});
