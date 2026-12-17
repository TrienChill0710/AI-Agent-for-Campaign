import { beforeEach, describe, expect, it } from 'vitest';
import { useSharedLayerOnboardingStore } from '@/stores/sharedLayerOnboardingStore';

const store = () => useSharedLayerOnboardingStore.getState();

beforeEach(() => {
  useSharedLayerOnboardingStore.setState({
    isPanelOpen: false,
    hoverRequestCount: 0,
    createdTooltip: null,
  });
});

describe('useSharedLayerOnboardingStore', () => {
  it('opens and closes the panel', () => {
    store().openPanel();
    expect(store().isPanelOpen).toBe(true);
    store().closePanel();
    expect(store().isPanelOpen).toBe(false);
  });

  it('counts every hover onboarding request', () => {
    store().requestHoverOnboarding();
    store().requestHoverOnboarding();
    expect(store().hoverRequestCount).toBe(2);
  });

  it('stores and clears the created-tooltip target', () => {
    store().setCreatedTooltip({ layoutId: 'board-1', layerId: 'txt' });
    expect(store().createdTooltip).toEqual({ layoutId: 'board-1', layerId: 'txt' });
    store().setCreatedTooltip(null);
    expect(store().createdTooltip).toBeNull();
  });
});
