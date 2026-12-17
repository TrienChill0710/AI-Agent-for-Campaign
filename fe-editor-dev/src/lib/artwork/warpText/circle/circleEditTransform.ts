import { create } from 'zustand';

type CircleEditTransformState = {
  layerId: string | null;
  enter: (layerId: string) => void;
  exit: () => void;
};

export const useCircleEditTransform = create<CircleEditTransformState>((set) => ({
  layerId: null,
  enter: (layerId) => set({ layerId }),
  exit: () => set({ layerId: null }),
}));
