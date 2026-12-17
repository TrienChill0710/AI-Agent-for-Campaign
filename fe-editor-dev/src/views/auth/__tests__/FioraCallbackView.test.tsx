import { render, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  replace: vi.fn(),
  publish: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => mocks.searchParams,
  useRouter: () => ({ replace: mocks.replace }),
}));
vi.mock('@/utils/fiora-link-channel.util', () => ({ publishFioraLinkChange: mocks.publish }));

const { default: FioraCallbackView } = await import('@/views/auth/FioraCallbackView');

/** `window.close()` works only on a tab a script opened; `closes` says whether it does here. */
function mockClose(closes: boolean) {
  Object.defineProperty(window, 'closed', { configurable: true, writable: true, value: false });
  return vi.spyOn(window, 'close').mockImplementation(() => {
    Object.defineProperty(window, 'closed', { configurable: true, writable: true, value: closes });
  });
}

function renderAt(query: string) {
  mocks.searchParams = new URLSearchParams(query);
  return render(React.createElement(FioraCallbackView));
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('FioraCallbackView (spec P05 UC01 step 5)', () => {
  it('success + the MakeIt tab answered → announces the link and closes the connect tab', async () => {
    mocks.publish.mockResolvedValue(true);
    const close = mockClose(true);

    renderAt('status=success');

    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(mocks.publish).toHaveBeenCalledTimes(1);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('success + no MakeIt tab left → goes to Setting → Integration (Connected) itself', async () => {
    mocks.publish.mockResolvedValue(false);
    const close = mockClose(true);

    renderAt('status=success');

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/settings/integration'));
    expect(close).not.toHaveBeenCalled();
  });

  it('success but the tab cannot close itself → goes to Setting', async () => {
    mocks.publish.mockResolvedValue(true);
    mockClose(false);

    renderAt('status=success');

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/settings/integration'));
  });

  it('cancelled on the Authorize screen → closes with no message and announces nothing (UC01.2)', async () => {
    const close = mockClose(true);

    renderAt('status=error&error=access_denied');

    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(mocks.publish).not.toHaveBeenCalled();
  });

  it('any other error → closes the same way, no message (spec has no error screen here)', async () => {
    const close = mockClose(true);

    renderAt('status=error&error=FIORA_SHOP_LINKED_ELSEWHERE');

    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(mocks.publish).not.toHaveBeenCalled();
  });
});
