import { create } from 'zustand';

import type { AssetChooserKind } from '@makeit-pod/core/personalization/assetChooser';

export interface AssetChooserTarget {
  kind: AssetChooserKind;
  layoutId: string;
  layerId: string;
  fromAddPanel?: boolean;
}

interface AssetChooserState {
  target: AssetChooserTarget | null;
  openChooser: (target: AssetChooserTarget) => void;
  closeChooser: () => void;
}

export const useAssetChooserStore = create<AssetChooserState>()((set) => ({
  target: null,
  openChooser: (target) => set({ target }),
  closeChooser: () => set({ target: null }),
}));
