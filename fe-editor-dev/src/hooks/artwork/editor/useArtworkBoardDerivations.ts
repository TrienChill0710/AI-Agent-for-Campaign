import { useMemo } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { getToolbarAnchor } from '@/utils/artworkEditor.util';

type Params = {
  safeLayoutItems: ArtworkLayoutItem[];
  activeLayoutId: string | null;
  selectedLayoutIds: string[];
};

export function useArtworkBoardDerivations({
  safeLayoutItems,
  activeLayoutId,
  selectedLayoutIds,
}: Params) {
  const hasMultiSelection = selectedLayoutIds.length >= 2;

  // Only real boards participate in selection-toolbar derivations. Hidden
  // boards are fully invisible on canvas, so they never anchor the toolbar
  // (they can only be selected from the layers panel).
  const boardItems = useMemo(
    () => safeLayoutItems.filter((item) => !item.isCanvas && !item.hidden),
    [safeLayoutItems],
  );

  const activeBoard = useMemo(
    () => boardItems.find((board) => board.id === activeLayoutId) ?? null,
    [boardItems, activeLayoutId],
  );

  const selectedBoards = useMemo(
    () => boardItems.filter((board) => selectedLayoutIds.includes(board.id)),
    [boardItems, selectedLayoutIds],
  );

  const toolbarAnchor = useMemo(
    () => getToolbarAnchor(selectedBoards, activeBoard, hasMultiSelection),
    [selectedBoards, activeBoard, hasMultiSelection],
  );

  return { activeBoard, hasMultiSelection, selectedBoards, toolbarAnchor };
}
