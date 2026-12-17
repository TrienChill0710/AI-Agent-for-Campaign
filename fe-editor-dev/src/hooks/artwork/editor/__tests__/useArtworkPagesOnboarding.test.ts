import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import { useArtworkPagesOnboarding } from '@/hooks/artwork/editor/useArtworkPagesOnboarding';

function markPagesOnboardingSeen(): void {
  localStorage.setItem(ARTWORK_ONBOARDING_STORAGE_KEY, JSON.stringify({ 'pages-intro': true }));
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  localStorage.clear();
});

describe('useArtworkPagesOnboarding', () => {
  it('shows onboarding the first time the dropdown opens', () => {
    const { result } = renderHook(({ isOpen }) => useArtworkPagesOnboarding(isOpen), {
      initialProps: { isOpen: true },
    });
    expect(result.current.showOnboarding).toBe(true);
  });

  it('does not show onboarding while the dropdown is closed', () => {
    const { result } = renderHook(({ isOpen }) => useArtworkPagesOnboarding(isOpen), {
      initialProps: { isOpen: false },
    });
    expect(result.current.showOnboarding).toBe(false);
  });

  it('never shows onboarding when the seen flag is already set', () => {
    markPagesOnboardingSeen();
    const { result } = renderHook(({ isOpen }) => useArtworkPagesOnboarding(isOpen), {
      initialProps: { isOpen: true },
    });
    expect(result.current.showOnboarding).toBe(false);
  });

  it('"Got it" persists the seen flag and hides onboarding for good', () => {
    const { result, rerender } = renderHook(({ isOpen }) => useArtworkPagesOnboarding(isOpen), {
      initialProps: { isOpen: true },
    });
    expect(result.current.showOnboarding).toBe(true);

    act(() => result.current.gotIt());
    expect(result.current.showOnboarding).toBe(false);
    expect(JSON.parse(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY) ?? '{}')).toEqual({
      'pages-intro': true,
    });

    // Closing and reopening the dropdown must not resurface it.
    rerender({ isOpen: false });
    rerender({ isOpen: true });
    expect(result.current.showOnboarding).toBe(false);
  });

  it('dismissing for the session (Esc / backdrop) hides it only until the next open', () => {
    const { result, rerender } = renderHook(({ isOpen }) => useArtworkPagesOnboarding(isOpen), {
      initialProps: { isOpen: true },
    });
    expect(result.current.showOnboarding).toBe(true);

    act(() => result.current.hideForSession());
    expect(result.current.showOnboarding).toBe(false);
    expect(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY)).toBeNull();

    // Close then reopen the dropdown — session hide resets, onboarding is shown again.
    rerender({ isOpen: false });
    rerender({ isOpen: true });
    expect(result.current.showOnboarding).toBe(true);
  });
});
