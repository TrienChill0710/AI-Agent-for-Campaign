import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';

const service = vi.hoisted(() => ({
  fetchFioraConnection: vi.fn(),
  startFioraConnect: vi.fn(),
  launchFiora: vi.fn(),
}));

vi.mock('@/lib/services/fiora.service', () => service);

const { useFioraConnection } = await import('@/hooks/useFioraConnection');

const CONNECTED = { connected: true, fioraEmail: 'owner@example.com', connectedAt: '2026-11-26' };
const DISCONNECTED = { connected: false, fioraEmail: null, connectedAt: null };

function renderFiora() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
  return {
    ...renderHook(() => useFioraConnection(), {
      wrapper: ({ children }) =>
        React.createElement(QueryClientProvider, { client: queryClient }, children),
    }),
    invalidateSpy,
  };
}

/** A fake window returned by `window.open`; `location.href` records where it was sent. */
function fakeWindow() {
  return {
    closed: false,
    opener: {} as unknown,
    location: { href: '' },
    focus: vi.fn(),
    close: vi.fn(function (this: { closed: boolean }) {
      this.closed = true;
    }),
  };
}

let openSpy: MockInstance<typeof window.open>;

beforeEach(() => {
  openSpy = vi.spyOn(window, 'open');
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('useFioraConnection — launch', () => {
  it('opens the tab inside the click, then sends it to the launch URL', async () => {
    service.fetchFioraConnection.mockResolvedValue(CONNECTED);
    service.launchFiora.mockResolvedValue('https://fiora.test/auth/makeit?code=abc');
    const tab = fakeWindow();
    openSpy.mockReturnValue(tab as unknown as Window);

    const { result } = renderFiora();
    await waitFor(() => expect(result.current.status).toBe('connected'));

    await act(async () => {
      await result.current.launch();
    });

    expect(openSpy).toHaveBeenCalledWith('', '_blank');
    expect(tab.opener).toBeNull();
    await waitFor(() => expect(tab.location.href).toBe('https://fiora.test/auth/makeit?code=abc'));
  });

  it('goes back to Not connected on FIORA_REAUTH_REQUIRED', async () => {
    service.fetchFioraConnection.mockResolvedValue(CONNECTED);
    service.launchFiora.mockRejectedValue({
      statusCode: 401,
      message: 'Reconnect',
      errorCode: 'FIORA_REAUTH_REQUIRED',
    });
    const tab = fakeWindow();
    openSpy.mockReturnValue(tab as unknown as Window);

    const { result, invalidateSpy } = renderFiora();
    await waitFor(() => expect(result.current.status).toBe('connected'));

    service.fetchFioraConnection.mockResolvedValue(DISCONNECTED);
    await act(async () => {
      await result.current.launch();
    });

    expect(tab.close).toHaveBeenCalled();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['fiora-connection'] });
    await waitFor(() => expect(result.current.status).toBe('disconnected'));
  });

  it('closes the tab on any other launch failure, no extra message', async () => {
    service.fetchFioraConnection.mockResolvedValue(CONNECTED);
    service.launchFiora.mockRejectedValue({ statusCode: 500, message: 'Fiora is down' });
    const tab = fakeWindow();
    openSpy.mockReturnValue(tab as unknown as Window);

    const { result } = renderFiora();
    await waitFor(() => expect(result.current.status).toBe('connected'));

    await act(async () => {
      await result.current.launch();
    });

    expect(tab.close).toHaveBeenCalled();
    expect(result.current.status).toBe('connected');
  });
});

describe('useFioraConnection — connect (spec P05: a new tab, never a popup)', () => {
  it('does nothing when the new tab is blocked, never asks the API', async () => {
    service.fetchFioraConnection.mockResolvedValue(DISCONNECTED);
    openSpy.mockReturnValue(null);

    const { result } = renderFiora();
    await waitFor(() => expect(result.current.status).toBe('disconnected'));

    await act(async () => {
      await result.current.connect();
    });

    expect(service.startFioraConnect).not.toHaveBeenCalled();
  });

  it('opens a plain new tab (no popup features) and sends it to the Fiora connect flow', async () => {
    service.fetchFioraConnection.mockResolvedValue(DISCONNECTED);
    service.startFioraConnect.mockResolvedValue('https://fiora.test/oauth/authorize?state=s');
    const tab = fakeWindow();
    openSpy.mockReturnValue(tab as unknown as Window);

    const { result } = renderFiora();
    await waitFor(() => expect(result.current.status).toBe('disconnected'));

    await act(async () => {
      await result.current.connect();
    });

    expect(openSpy).toHaveBeenCalledWith('', '_blank');
    expect(tab.opener).toBeNull();
    expect(tab.location.href).toBe('https://fiora.test/oauth/authorize?state=s');
    expect(result.current.status).toBe('connecting');
  });

  it('focuses the connect tab instead of opening a second one', async () => {
    service.fetchFioraConnection.mockResolvedValue(DISCONNECTED);
    service.startFioraConnect.mockResolvedValue('https://fiora.test/oauth/authorize');
    const tab = fakeWindow();
    openSpy.mockReturnValue(tab as unknown as Window);

    const { result } = renderFiora();
    await waitFor(() => expect(result.current.status).toBe('disconnected'));
    await act(async () => {
      await result.current.connect();
    });
    await act(async () => {
      await result.current.connect();
    });

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(tab.focus).toHaveBeenCalled();
  });

  it('re-reads the link once the connect tab is closed (approved, cancelled or shut midway)', async () => {
    service.fetchFioraConnection.mockResolvedValue(DISCONNECTED);
    service.startFioraConnect.mockResolvedValue('https://fiora.test/oauth/authorize');
    const tab = fakeWindow();
    openSpy.mockReturnValue(tab as unknown as Window);

    const { result } = renderFiora();
    await waitFor(() => expect(result.current.status).toBe('disconnected'));
    await act(async () => {
      await result.current.connect();
    });

    service.fetchFioraConnection.mockResolvedValue(CONNECTED);
    tab.closed = true;

    await waitFor(() => expect(result.current.status).toBe('connected'));
  });

  it('closes the tab when the connect request fails, Setting stays Not connected', async () => {
    service.fetchFioraConnection.mockResolvedValue(DISCONNECTED);
    service.startFioraConnect.mockRejectedValue({ statusCode: 500, message: 'Nope' });
    const tab = fakeWindow();
    openSpy.mockReturnValue(tab as unknown as Window);

    const { result } = renderFiora();
    await waitFor(() => expect(result.current.status).toBe('disconnected'));
    await act(async () => {
      await result.current.connect();
    });

    expect(tab.close).toHaveBeenCalled();
    expect(result.current.status).toBe('disconnected');
  });
});
