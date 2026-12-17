import { act, render, renderHook, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useModalStore } from '@/stores/modalStore';
import useStorefrontSettingsLeaveGuard from '../useStorefrontSettingsLeaveGuard';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, back: vi.fn() }) }));

const isConfirmOpen = () => Boolean(useModalStore.getState().generalModal.isOpen);

/** Renders the dialog the guard put in the modal store and presses one of its buttons. */
async function press(name: 'Leave' | 'Stay') {
  render(useModalStore.getState().generalModal.component as ReactElement);
  await userEvent.setup().click(screen.getByRole('button', { name }));
}

describe('useStorefrontSettingsLeaveGuard', () => {
  let go: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // A previous page to return to, below this page's own entry.
    window.history.pushState({}, '', window.location.href);
    go = vi.spyOn(window.history, 'go').mockImplementation(() => {});
    useModalStore.setState((state) => ({
      generalModal: { ...state.generalModal, isOpen: false, component: undefined },
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    push.mockReset();
  });

  it('steps over its own guard entry when Leave is chosen from an in-app Back', async () => {
    const { result } = renderHook(() => useStorefrontSettingsLeaveGuard(true));
    act(() => result.current.confirmLeave({ onConfirm: result.current.goBack }));

    await press('Leave');

    // One guard entry + this page's entry — a plain back would stay here.
    expect(go).toHaveBeenCalledWith(-2);
    expect(isConfirmOpen()).toBe(false);
  });

  it('does not ask again for the navigation it just confirmed', async () => {
    /* Captured rather than dispatched: a real `beforeunload` on window also
       tears down react-aria's global focus tracking, which throws in jsdom. */
    const addListener = vi.spyOn(window, 'addEventListener');
    const { result } = renderHook(() => useStorefrontSettingsLeaveGuard(true));
    const onBeforeUnload = addListener.mock.calls.find(([type]) => type === 'beforeunload')?.[1] as
      | ((event: Event) => void)
      | undefined;
    act(() => result.current.confirmLeave({ onConfirm: result.current.goBack }));
    await press('Leave');

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(isConfirmOpen()).toBe(false);
    const unload = new Event('beforeunload', { cancelable: true });
    onBeforeUnload?.(unload);
    expect(onBeforeUnload).toBeDefined();
    expect(unload.defaultPrevented).toBe(false);
  });

  it('asks on the browser Back, then leaves past the page once confirmed', async () => {
    renderHook(() => useStorefrontSettingsLeaveGuard(true));

    // The browser popped the guard entry itself.
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(isConfirmOpen()).toBe(true);

    await press('Leave');
    expect(go).toHaveBeenCalledWith(-1);
  });

  it('re-arms the guard when the merchant stays', async () => {
    renderHook(() => useStorefrontSettingsLeaveGuard(true));
    const pushState = vi.spyOn(window.history, 'pushState');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await press('Stay');

    expect(pushState).toHaveBeenCalledWith({ unsavedChangesGuard: true }, '', window.location.href);
    expect(go).not.toHaveBeenCalled();
  });
});
