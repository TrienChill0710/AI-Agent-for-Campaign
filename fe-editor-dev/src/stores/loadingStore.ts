import { create } from 'zustand';

export interface LoadingStoreState {
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

export const useLoadingStore = create<LoadingStoreState>((set) => ({
  loading: false,
  setLoading: (loading) => set({ loading }),
}));
