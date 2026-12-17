import { create } from 'zustand';
import { persistOnboardingSeen, readOnboardingSeen } from '@/stores/artwork/objectStore.utils';

export type ArtworkObjectTypeFilter = 'all' | 'object' | 'folder';

/**
 * Library entries mirror `/api/artwork-object` rows. `id` is namespaced by kind
 * (`object-12`, `folder-12`) because objects and folders have separate id
 * spaces on the backend but share one grid/selection; `serverId` is the raw id.
 */
export interface ArtworkObjectItem {
  id: string;
  serverId: number;
  kind: 'object';
  name: string;
  thumbnailSeed: string;
  /** Uploaded thumbnail URL returned by the object API. */
  thumbnailUrl?: string;
  folderId: string | null;
  createdAt: number;
  /** Last time the object was placed (`lastUsedAt`), falling back to `createdAt`. */
  lastViewedAt: number;
}

export interface ArtworkObjectFolder {
  id: string;
  serverId: number;
  kind: 'folder';
  name: string;
  objectCount: number;
  createdAt: number;
  lastViewedAt: number;
}

export type ArtworkLibraryEntry = ArtworkObjectItem | ArtworkObjectFolder;

export type ArtworkObjectOnboardingStep = 0 | 1 | 2;

interface ObjectStoreState {
  onboardingSeen: boolean;
  onboardingStep: ArtworkObjectOnboardingStep;
  markOnboardingSeen: () => void;
  beginOnboarding: () => void;
  advanceOnboarding: () => void;
}

// UI-only state. The object library itself is server data, fetched with React
// Query (`useArtworkObjectLibrary`); nothing is persisted to localStorage here.
export const useObjectStore = create<ObjectStoreState>()((set, get) => ({
  onboardingSeen: readOnboardingSeen(),
  onboardingStep: 0,

  markOnboardingSeen: () => {
    persistOnboardingSeen();
    set({ onboardingSeen: true });
  },

  beginOnboarding: () => {
    if (get().onboardingSeen) return;
    set({ onboardingStep: 1 });
  },

  advanceOnboarding: () => {
    const { onboardingStep } = get();
    if (onboardingStep === 1) {
      set({ onboardingStep: 2 });
      return;
    }
    if (onboardingStep === 2) {
      persistOnboardingSeen();
      set({ onboardingStep: 0, onboardingSeen: true });
    }
  },
}));
