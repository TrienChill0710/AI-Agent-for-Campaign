import { create } from 'zustand';

export type SharedLayerCreatedTooltipTarget = { layoutId: string; layerId: string };

interface SharedLayerOnboardingState {
  isPanelOpen: boolean;
  hoverRequestCount: number;
  createdTooltip: SharedLayerCreatedTooltipTarget | null;
  openPanel: () => void;
  closePanel: () => void;
  requestHoverOnboarding: () => void;
  setCreatedTooltip: (target: SharedLayerCreatedTooltipTarget | null) => void;
}

export const useSharedLayerOnboardingStore = create<SharedLayerOnboardingState>((set) => ({
  isPanelOpen: false,
  hoverRequestCount: 0,
  createdTooltip: null,
  openPanel: () => set({ isPanelOpen: true }),
  closePanel: () => set({ isPanelOpen: false }),
  requestHoverOnboarding: () =>
    set((state) => ({ hoverRequestCount: state.hoverRequestCount + 1 })),
  setCreatedTooltip: (createdTooltip) => set({ createdTooltip }),
}));
