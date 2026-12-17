import { create } from 'zustand';
import type { SelectedMockup } from '@/interfaces/mockup.interface';
import { useMockupEditorStore } from './mockupEditorStore';

export interface MockupWorkspaceState {
  selectedMockups: SelectedMockup[];
  activeMockupId: string | null;
  mockupCounter: number;
  setSelectedMockups: (
    value: SelectedMockup[] | ((prev: SelectedMockup[]) => SelectedMockup[]),
  ) => void;
  setActiveMockupId: (value: string | null) => void;
  incrementMockupCounter: () => number;
  deleteMockup: (mockupId: string) => void;
  renameMockup: (mockupId: string, name: string) => void;
}

export const useMockupWorkspaceStore = create<MockupWorkspaceState>((set, get) => ({
  selectedMockups: [],
  activeMockupId: null,
  mockupCounter: 0,
  setSelectedMockups: (value) =>
    set((s) => ({
      selectedMockups: typeof value === 'function' ? value(s.selectedMockups) : value,
    })),
  setActiveMockupId: (id) => {
    const { activeMockupId: prevId, selectedMockups } = get();
    if (id === prevId) return;

    const newMockup = selectedMockups.find((m) => m.id === id);
    const prevMockup = selectedMockups.find((m) => m.id === prevId);
    if (newMockup && prevMockup) {
      useMockupEditorStore.setState({
        replacedMockupImage: prevMockup.preview,
        revealAnimation: {
          isAnimating: true,
          previousImageUrl: prevMockup.preview,
          newImageUrl: newMockup.preview,
        },
      });
    }

    set({ activeMockupId: id });
  },
  incrementMockupCounter: () => {
    const newCounter = get().mockupCounter + 1;
    set({ mockupCounter: newCounter });
    return newCounter;
  },
  deleteMockup: (mockupId: string) => {
    const { activeMockupId, selectedMockups, setActiveMockupId } = get();
    const deletedIndex = selectedMockups.findIndex((m) => m.id === mockupId);
    const updatedMockups = selectedMockups.filter((m) => m.id !== mockupId);

    // Switch active first (deleted mockup still in list so setActiveMockupId can find prevMockup for animation)
    if (activeMockupId === mockupId && updatedMockups.length > 0) {
      const nextIndex = deletedIndex < updatedMockups.length ? deletedIndex : deletedIndex - 1;
      setActiveMockupId(updatedMockups[nextIndex].id);
    }

    // Remove from list after switching
    set({ selectedMockups: updatedMockups });

    // Clear the deleted mockup's undo/redo session so its stale history
    // doesn't linger in memory (the session is also orphaned — no UI path
    // re-enters it — but clearing keeps allUndoSessions tidy).
    useMockupEditorStore.getState().clearUndoSession(mockupId);
  },
  renameMockup: (mockupId: string, name: string) => {
    set((s) => ({
      selectedMockups: s.selectedMockups.map((m) => (m.id === mockupId ? { ...m, name } : m)),
    }));
  },
}));
