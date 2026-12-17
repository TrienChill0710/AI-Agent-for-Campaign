import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn() },
  cookies: { current: {} as Record<string, string | undefined> },
  login: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => mocks.router }));

vi.mock('@/hooks/useCookies.hook', () => ({
  default: () => ({
    getCookie: (name: string) => mocks.cookies.current[name],
    setCookie: vi.fn(),
  }),
}));

vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  authControllerLoginMutation: () => ({ mutationFn: mocks.login }),
}));

const { default: LoginView } = await import('@/views/auth/LoginView');

const AUTHORIZE_PATH = '/oauth/authorize?client_id=fiora-client&state=st-1';

function renderAt(search: string) {
  window.history.pushState({}, '', `/login${search}`);
  const queryClient = new QueryClient();
  return render(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(LoginView),
    ),
  );
}

async function signIn() {
  await userEvent.type(screen.getByPlaceholderText('mystore.myshopify.com'), 'demo.myshopify.com');
  await userEvent.type(screen.getByPlaceholderText('Enter your password'), 'secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
}

beforeEach(() => {
  mocks.cookies.current = {};
  mocks.login.mockResolvedValue({ data: { accessToken: 'a', refreshToken: 'r' } });
});

afterEach(() => {
  vi.clearAllMocks();
  window.history.pushState({}, '', '/');
});

describe('LoginView redirect-back', () => {
  it('from the partner Authorize screen: the P05 Sign in with only Continue with Shopify', async () => {
    renderAt(`?callbackUrl=${encodeURIComponent(AUTHORIZE_PATH)}`);

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByText('Sign in to your MakeIt POD Workstation')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue with Shopify' })).toBeInTheDocument();
    // Spec P05 IN-03: no shop domain / password form on this screen.
    expect(screen.queryByPlaceholderText('mystore.myshopify.com')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
  });

  it('Continue with Shopify keeps the way back to Authorize for after Shopify', async () => {
    window.localStorage.clear();
    renderAt(`?callbackUrl=${encodeURIComponent(AUTHORIZE_PATH)}`);

    await userEvent.click(await screen.findByRole('button', { name: 'Continue with Shopify' }));

    const kept = JSON.parse(window.localStorage.getItem('makeit:return-after-shopify') ?? '{}');
    expect(kept.path).toBe(AUTHORIZE_PATH);
    window.localStorage.clear();
  });

  it('goes home when callbackUrl points off-site', async () => {
    renderAt(`?callbackUrl=${encodeURIComponent('//evil.test/x')}`);

    await signIn();

    await waitFor(() => expect(mocks.router.push).toHaveBeenCalledWith('/'));
  });

  it('goes home when callbackUrl is another private page (only Authorize returns)', async () => {
    renderAt(`?callbackUrl=${encodeURIComponent('/settings/integration')}`);

    await signIn();

    await waitFor(() => expect(mocks.router.push).toHaveBeenCalledWith('/'));
  });

  it('without a callbackUrl: the usual form and Sign in with Shopify, nothing kept', async () => {
    window.localStorage.clear();
    renderAt('');
    expect(screen.queryByText('Sign in to your MakeIt POD Workstation')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in with Shopify' }));
    expect(window.localStorage.getItem('makeit:return-after-shopify')).toBeNull();
  });

  it('goes home without a callbackUrl', async () => {
    renderAt('');

    await signIn();

    await waitFor(() => expect(mocks.router.push).toHaveBeenCalledWith('/'));
  });

  it('sends an already signed-in user straight to the callbackUrl', () => {
    mocks.cookies.current = { SESSION: 'token' };
    renderAt(`?callbackUrl=${encodeURIComponent(AUTHORIZE_PATH)}`);

    expect(mocks.router.replace).toHaveBeenCalledWith(AUTHORIZE_PATH);
  });
});
