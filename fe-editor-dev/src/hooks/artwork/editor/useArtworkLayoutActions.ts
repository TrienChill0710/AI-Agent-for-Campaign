import { useCallback, type RefObject } from 'react';
import toast from '@/components/system/Toast/Toast';
import { LAYOUT_CREATION_BLOCKED_TOAST } from '@/constants/artworkEditor.constants';
import { useAddNewLayout } from '@/hooks/artwork/editor/useAddNewLayout';
import type { ArtworkLayoutCamera } from '@makeit-pod/core/artwork/model/layout';
import {
  useArtworkEditorActions,
  useArtworkEditorStore,
  type ArtworkLayoutDirection,
} from '@/stores/artworkEditorStore';

type ArrangeMode = 'horizontal' | 'vertical' | 'grid';

type Params = {
  viewportRef: RefObject<HTMLDivElement | null>;
  setCamera: (
    next: ArtworkLayoutCamera | ((prev: ArtworkLayoutCamera) => ArtworkLayoutCamera),
  ) => void;
  selectedLayoutIds: string[];
  onAfterCreateLayout?: () => void;
};

export function useArtworkLayoutActions({
  viewportRef,
  setCamera,
  selectedLayoutIds,
  onAfterCreateLayout,
}: Params) {
  const { duplicateLayouts, arrangeLayouts, deleteLayouts } = useArtworkEditorActions();
  const { addNewLayout, focusLayout, focusLayouts } = useAddNewLayout({
    viewportRef,
    setCamera,
  });

  const handleCreateLayout = useCallback(
    (sourceLayoutId?: string, direction?: ArtworkLayoutDirection) => {
      const nextLayoutId = addNewLayout(sourceLayoutId, direction);
      // `null` = layout cap — the store already toasted the limit.
      if (nextLayoutId === null) return;

      if (!nextLayoutId) {
        toast.warn(LAYOUT_CREATION_BLOCKED_TOAST);
        return;
      }

      onAfterCreateLayout?.();
      useArtworkEditorStore.getState().commitCanvas();
    },
    [addNewLayout, onAfterCreateLayout],
  );

  const handleDeleteSelectedLayouts = useCallback(
    (layoutIds: string[]) => {
      if (layoutIds.length === 0) return;

      const nextActiveId = deleteLayouts(layoutIds);
      if (nextActiveId) focusLayout(nextActiveId);
      useArtworkEditorStore.getState().commitCanvas();
    },
    [deleteLayouts, focusLayout],
  );

  const handleArrangeLayouts = useCallback(
    (mode: ArrangeMode) => {
      arrangeLayouts(selectedLayoutIds, mode);
      focusLayouts(selectedLayoutIds);
      useArtworkEditorStore.getState().commitCanvas();
    },
    [arrangeLayouts, focusLayouts, selectedLayoutIds],
  );

  const handleDuplicateSelectedLayouts = useCallback(
    (layoutIds: string[]) => {
      if (layoutIds.length === 0) return;
      const duplicatedIds = duplicateLayouts(layoutIds);
      focusLayouts(duplicatedIds);
      useArtworkEditorStore.getState().commitCanvas();
    },
    [duplicateLayouts, focusLayouts],
  );

  const handleUndo = useCallback(() => {
    const snapshot = useArtworkEditorStore.getState().undo();
    if (snapshot?.activeLayoutId) focusLayout(snapshot.activeLayoutId);
  }, [focusLayout]);

  const handleRedo = useCallback(() => {
    const snapshot = useArtworkEditorStore.getState().redo();
    if (snapshot?.activeLayoutId) focusLayout(snapshot.activeLayoutId);
  }, [focusLayout]);

  return {
    handleCreateLayout,
    handleDeleteSelectedLayouts,
    handleArrangeLayouts,
    handleDuplicateSelectedLayouts,
    handleUndo,
    handleRedo,
  };
}
