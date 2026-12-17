import { create } from 'zustand';
import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import { createToolOnboardingSeen } from '@/hooks/artwork/editor/toolOnboardingSeen';

const PANEL_FLAG = 'panel';
const onboardingSeen = createToolOnboardingSeen(ARTWORK_ONBOARDING_STORAGE_KEY, 'addLayout');

interface AddLayoutOnboardingState {
  isPanelOpen: boolean;
  hiddenForSession: boolean;
  requestHoverOnboarding: () => void;
  gotIt: () => void;
  dismissForSession: () => void;
}

export const useAddLayoutOnboardingStore = create<AddLayoutOnboardingState>((set, get) => ({
  isPanelOpen: false,
  hiddenForSession: false,
  requestHoverOnboarding: () => {
    if (get().isPanelOpen || get().hiddenForSession || onboardingSeen.hasSeen(PANEL_FLAG)) return;
    set({ isPanelOpen: true });
  },
  gotIt: () => {
    onboardingSeen.markSeen(PANEL_FLAG);
    set({ isPanelOpen: false });
  },
  dismissForSession: () => set({ isPanelOpen: false, hiddenForSession: true }),
}));
