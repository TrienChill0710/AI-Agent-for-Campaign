import { create } from 'zustand';
import type { StarMapLocation } from '@makeit-pod/core/artwork/layers/starmap/engine/types';

/**
 * What the buyer preview shows (theme, date, location) and the theme Edit style is open on,
 * for one star map. Editor-only state: nothing here is saved or undone.
 */
interface StarMapStyleState {
  layerId: string | null;
  previewThemeId: string | null;
  editingThemeId: string | null;
  previewDate: string | null;
  previewLocation: StarMapLocation | null;
  preview: (layerId: string, themeId: string) => void;
  edit: (layerId: string, themeId: string) => void;
  closeEdit: () => void;
  previewDateFor: (layerId: string, date: string) => void;
  previewLocationFor: (layerId: string, location: StarMapLocation) => void;
}

const EMPTY = {
  previewThemeId: null,
  editingThemeId: null,
  previewDate: null,
  previewLocation: null,
};

export const useStarMapStyleStore = create<StarMapStyleState>((set, get) => {
  const forLayer = (layerId: string) =>
    get().layerId === layerId ? { layerId } : { ...EMPTY, layerId };
  return {
    layerId: null,
    ...EMPTY,
    preview: (layerId, themeId) => set({ ...forLayer(layerId), previewThemeId: themeId }),
    edit: (layerId, themeId) =>
      set({ ...forLayer(layerId), previewThemeId: themeId, editingThemeId: themeId }),
    closeEdit: () => set({ editingThemeId: null }),
    previewDateFor: (layerId, date) => set({ ...forLayer(layerId), previewDate: date }),
    previewLocationFor: (layerId, location) =>
      set({ ...forLayer(layerId), previewLocation: location }),
  };
});

type LayerField = 'previewThemeId' | 'editingThemeId' | 'previewDate' | 'previewLocation';

/** A preview field of `layerId`; null for any other star map. */
export function useStarMapPreviewFor<F extends LayerField>(
  layerId: string | undefined,
  field: F,
): StarMapStyleState[F] | null {
  return useStarMapStyleStore((state) =>
    layerId && state.layerId === layerId ? state[field] : null,
  );
}

export function useStarMapThemeFor(
  layerId: string | undefined,
  field: 'previewThemeId' | 'editingThemeId',
): string | null {
  return useStarMapPreviewFor(layerId, field);
}
