import { create } from 'zustand';

interface LayoutBackgroundPanelState {
  layoutId: string | null;
  toggle: (layoutId: string) => void;
  close: () => void;
}

export const useLayoutBackgroundPanelStore = create<LayoutBackgroundPanelState>((set) => ({
  layoutId: null,
  toggle: (layoutId) =>
    set((state) => ({ layoutId: state.layoutId === layoutId ? null : layoutId })),
  close: () => set({ layoutId: null }),
}));
