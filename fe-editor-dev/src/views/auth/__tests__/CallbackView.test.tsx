import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn() },
  setCookie: vi.fn(),
  callback: vi.fn(),
  assign: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => mocks.router,
  useSearchParams: () => new URLSearchParams('code=c1&shop=demo.myshopify.com&state=s1&host=h'),
}));
vi.mock('@/hooks/useCookies.hook', () => ({
  default: () => ({ getCookie: vi.fn(), setCookie: mocks.setCookie }),
}));
vi.mock('@/hooks/useMinimumLoading', () => ({ useMinimumLoading: () => false }));
vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  authControllerCallbackOptions: () => ({
    queryKey: ['shopify-callback'],
    queryFn: mocks.callback,
  }),
}));

const { default: CallbackView } = await import('@/views/auth/CallbackView');
const { rememberReturnPath } = await import('@/utils/redirectBack.util');

const AUTHORIZE_PATH = '/oauth/authorize?client_id=fiora&redirect_uri=x&state=st-1';
const originalLocation = window.location;

const renderView = () =>
  render(
    React.createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      React.createElement(CallbackView),
    ),
  );

beforeEach(() => {
  window.localStorage.clear();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...originalLocation, assign: mocks.assign, href: originalLocation.href },
  });
});

afterEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

describe('CallbackView — after Sign in with Shopify', () => {
  it('signed in from the partner Authorize screen: back to it (before billing), once', async () => {
    rememberReturnPath(AUTHORIZE_PATH);
    mocks.callback.mockResolvedValue({
      data: { accessToken: 'at', refreshToken: 'rt', redirectUrl: '/billing' },
    });
    renderView();

    await waitFor(() => expect(mocks.assign).toHaveBeenCalledWith(AUTHORIZE_PATH));
    expect(mocks.setCookie).toHaveBeenCalledWith('SESSION', 'at', { path: '/' });
    expect(mocks.router.push).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('makeit:return-after-shopify')).toBeNull();
  });

  it('a plain Shopify sign-in still goes home', async () => {
    mocks.callback.mockResolvedValue({ data: { accessToken: 'at', refreshToken: 'rt' } });
    renderView();

    await waitFor(() => expect(mocks.router.push).toHaveBeenCalledWith('/'));
    expect(mocks.assign).not.toHaveBeenCalled();
  });
});
