import { useCallback } from 'react';
import type { Swiper as SwiperType } from 'swiper';
import { useMockupEditorStore, useMockupWorkspaceStore } from '@/stores/mockup';
import { beginMockupSwitch, endMockupSwitch } from '@/stores/mockup/mockupEditorStore';
import type {
  BackgroundTransform,
  MockupImageTransform,
} from '@makeit-pod/core/mockup/model/mockup';

interface MockupImage {
  id: string;
  src: string;
}

interface UseMockupSelectOptions {
  swiperInstance: SwiperType | null;
  mockupImages: MockupImage[];
  defaultMockupImageTransform?: MockupImageTransform;
  defaultBackgroundTransform?: BackgroundTransform;
}

/**
 * Hook để handle mockup selection trong editor canvas
 * Cập nhật activeMockupId, carousel position, và transform state cùng lúc
 * Không cần useEffect khi dùng hook này - tất cả state logic nằm trong callback
 */
export const useMockupSelect = ({
  swiperInstance,
  mockupImages,
  defaultMockupImageTransform,
  defaultBackgroundTransform,
}: UseMockupSelectOptions) => {
  const setActiveMockupId = useMockupWorkspaceStore((s) => s.setActiveMockupId);

  const handleMockupSelect = useCallback(
    (mockupId: string) => {
      const editorState = useMockupEditorStore.getState();
      const selectedMockup = mockupImages.find((m) => m.id === mockupId);

      // Suppress the auto-commit subscriber while we save the outgoing mockup's
      // transforms/undo session and load the incoming mockup's. Without this,
      // the save/load would mutate snapshot fields and push a spurious undo
      // entry. The flag is scoped to the switch only; subsequent genuine edits
      // still commit normally.
      beginMockupSwitch();
      try {
        // 1. Save current mockup's transforms before switching.
        // Use the workspace store's activeMockupId as the source of truth for
        // the outgoing mockup id instead of matching by preview URL, which is
        // ambiguous when two mockups share the same preview URL.
        const prevMockupId = useMockupWorkspaceStore.getState().activeMockupId;
        if (prevMockupId) {
          useMockupEditorStore.setState((s) => ({
            allMockupImageTransforms: {
              ...s.allMockupImageTransforms,
              [prevMockupId]: s.mockupImageTransform,
            },
            allBackgroundTransforms: {
              ...s.allBackgroundTransforms,
              [prevMockupId]: s.backgroundTransform,
            },
          }));
          // Save the outgoing mockup's undo/redo session so its history is
          // preserved and isolated. Each mockup keeps its own past/future.
          useMockupEditorStore.getState().saveUndoSession(prevMockupId);
        }

        // 2. Update active mockup ID
        setActiveMockupId(mockupId);

        // 3. Load saved transforms for new mockup, or use defaults
        const savedImage = editorState.allMockupImageTransforms[mockupId];
        const savedBackground = editorState.allBackgroundTransforms[mockupId];

        // 4. Update editor state: transforms, selection
        if (selectedMockup?.src) {
          useMockupEditorStore.setState({
            currentMockupImageUrl: selectedMockup.src,
            selectedNodeId: null,
            selectedPrintAreaId: null,
            selectedPrintAreaIds: [],
            isPrintAreaSelected: false,
            selectedLayerType: null,
            ...(savedImage || defaultMockupImageTransform
              ? { mockupImageTransform: savedImage ?? defaultMockupImageTransform }
              : {}),
            ...(savedBackground || defaultBackgroundTransform
              ? { backgroundTransform: savedBackground ?? defaultBackgroundTransform }
              : {}),
          });
        }

        // 5. Restore (or initialise) the incoming mockup's undo/redo session.
        // This swaps in that mockup's own past/future/baseline/present so
        // Ctrl+Z on mockup B only reverts mockup B, never mockup A.
        useMockupEditorStore.getState().loadUndoSession(mockupId);
      } finally {
        // Re-enable auto-commit synchronously so the first genuine edit after
        // the switch commits normally. The debounced timer (if any) started
        // during the switch would see the flag already cleared.
        endMockupSwitch();
      }

      // 6. Scroll carousel to selected mockup
      if (swiperInstance) {
        const index = mockupImages.findIndex((m) => m.id === mockupId);
        if (index >= 0) {
          swiperInstance.slideTo(index);
        }
      }

      // 7. Clear `replacedMockupImage` so CenterCanvas shows the new mockup
      // immediately. `setActiveMockupId` sets it to the previous mockup's
      // preview to drive a 1500ms reveal wipe via `useMockupRevealAnimation`,
      // but that hook is currently dead code (no caller), so without this
      // clear the canvas would keep showing the old mockup until the next
      // switch. Also reset `revealAnimation` so the state is consistent.
      useMockupEditorStore.setState({
        replacedMockupImage: null,
        revealAnimation: { isAnimating: false, previousImageUrl: null, newImageUrl: null },
      });
    },
    [
      mockupImages,
      setActiveMockupId,
      swiperInstance,
      defaultMockupImageTransform,
      defaultBackgroundTransform,
    ],
  );

  return handleMockupSelect;
};
