import { create } from 'zustand';

export interface SidebarStoreState {
  sidebarVisible: boolean;
  setSidebarVisible: (visible: boolean) => void;
  topNavigationVisible: boolean;
  setTopNavigationVisible: (visible: boolean) => void;
  sidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;
  assetsSidebarExpanded: boolean;
  setAssetsSidebarExpanded: (expanded: boolean) => void;
}

export const useSidebarStore = create<SidebarStoreState>((set) => ({
  sidebarVisible: true,
  setSidebarVisible: (sidebarVisible) => set({ sidebarVisible }),
  topNavigationVisible: true,
  setTopNavigationVisible: (topNavigationVisible) => set({ topNavigationVisible }),
  sidebarCollapsed: false,
  toggleSidebarCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  assetsSidebarExpanded: false,
  setAssetsSidebarExpanded: (assetsSidebarExpanded) => set({ assetsSidebarExpanded }),
}));
