import { useCallback, useMemo, useState } from 'react';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { useMockupEditorStore } from '@/stores/mockup';

interface UseCanvasContextMenuParams {
  selectedNodeId: string | null;
  printAreas: PrintAreaData[];
}

export function useCanvasContextMenu({ selectedNodeId, printAreas }: UseCanvasContextMenuParams) {
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);

  const contextMenuState = useMemo(() => {
    if (!selectedNodeId) {
      return {
        isTopLayer: false,
        isBottomLayer: false,
        isVisible: true,
        isLocked: false,
      };
    }

    const idx = printAreas.findIndex((pa) => pa.id === selectedNodeId);
    const pa = printAreas[idx];
    return {
      isTopLayer: idx === printAreas.length - 1,
      isBottomLayer: idx === 0,
      isVisible: pa?.visible !== false,
      isLocked: pa?.locked === true,
    };
  }, [selectedNodeId, printAreas]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const state = useMockupEditorStore.getState();
    if (!state.selectedNodeId && !state.selectedLayerType) return;

    setContextMenuPos({ x: e.clientX, y: e.clientY });
  }, []);

  return {
    contextMenuPos,
    setContextMenuPos,
    contextMenuState,
    handleContextMenu,
  };
}
