import { useMemo } from 'react';
import { useMockupEditorStore } from '@/stores/mockup';

export function useSelectedLayerActions(selectedNodeId: string | null) {
  return useMemo(() => {
    if (!selectedNodeId) {
      return {
        handleBringToFront: undefined,
        handleBringForward: undefined,
        handleSendBackward: undefined,
        handleSendToBack: undefined,
        handleToggleVisibility: undefined,
        handleToggleLock: undefined,
      };
    }

    return {
      handleBringToFront: () => useMockupEditorStore.getState().bringToFront(selectedNodeId),
      handleBringForward: () => useMockupEditorStore.getState().bringForward(selectedNodeId),
      handleSendBackward: () => useMockupEditorStore.getState().sendBackward(selectedNodeId),
      handleSendToBack: () => useMockupEditorStore.getState().sendToBack(selectedNodeId),
      handleToggleVisibility: () =>
        useMockupEditorStore.getState().toggleVisibility(selectedNodeId),
      handleToggleLock: () => useMockupEditorStore.getState().toggleLock(selectedNodeId),
    };
  }, [selectedNodeId]);
}
