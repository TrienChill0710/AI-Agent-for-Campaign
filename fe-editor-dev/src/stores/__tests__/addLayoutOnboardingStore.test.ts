import { beforeEach, describe, expect, it } from 'vitest';
import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import { useAddLayoutOnboardingStore } from '@/stores/addLayoutOnboardingStore';

const store = () => useAddLayoutOnboardingStore.getState();
const seenFlags = () => JSON.parse(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY) ?? '{}');

beforeEach(() => {
  localStorage.clear();
  useAddLayoutOnboardingStore.setState({ isPanelOpen: false, hiddenForSession: false });
});

describe('useAddLayoutOnboardingStore', () => {
  it('opens the panel on the first hover request', () => {
    store().requestHoverOnboarding();
    expect(store().isPanelOpen).toBe(true);
  });

  it('"Got it" closes the panel and remembers it across sessions', () => {
    store().requestHoverOnboarding();
    store().gotIt();

    expect(store().isPanelOpen).toBe(false);
    expect(seenFlags()).toEqual({ 'addLayout-panel': true });

    store().requestHoverOnboarding();
    expect(store().isPanelOpen).toBe(false);
  });

  it('keeps the flags other onboardings stored under the same key', () => {
    localStorage.setItem(ARTWORK_ONBOARDING_STORAGE_KEY, JSON.stringify({ 'pages-panel': true }));

    store().gotIt();

    expect(seenFlags()).toEqual({ 'pages-panel': true, 'addLayout-panel': true });
  });

  it('dismissing hides the panel for the session without persisting it', () => {
    store().requestHoverOnboarding();
    store().dismissForSession();

    expect(store().isPanelOpen).toBe(false);
    expect(store().hiddenForSession).toBe(true);
    expect(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY)).toBeNull();

    store().requestHoverOnboarding();
    expect(store().isPanelOpen).toBe(false);
  });

  it('reopens in a later session after a session-only dismissal', () => {
    store().requestHoverOnboarding();
    store().dismissForSession();
    useAddLayoutOnboardingStore.setState({ hiddenForSession: false });

    store().requestHoverOnboarding();

    expect(store().isPanelOpen).toBe(true);
  });

  it('does not notify subscribers when the panel is already open', () => {
    store().requestHoverOnboarding();
    let notifications = 0;
    const unsubscribe = useAddLayoutOnboardingStore.subscribe(() => {
      notifications += 1;
    });

    store().requestHoverOnboarding();
    unsubscribe();

    expect(notifications).toBe(0);
  });
});
